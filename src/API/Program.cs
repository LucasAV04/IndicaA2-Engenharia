using API.Homologation;
using API.ExceptionHandling;
using API.Authorization;
using API.OpenApi;
using API.Security;
using API.Processing;
using Application.Interfaces.Services;
using Application.Services;
using Infrastructure.DependencyInjection;
using Infrastructure.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var adminCommand = args.Length == 1 && args[0] is "--preflight-homologation"
    or "--migrate-homologation" or "--bootstrap-homologation";
#if PIX_SMOKE
var pixCommand = args is ["--pix-smoke-receive"];
#else
const bool pixCommand = false;
#endif
var builder = WebApplication.CreateBuilder(adminCommand || pixCommand ? [] : args);
if (adminCommand)
{
    using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(2));
    try
    {
        await HomologationEnvironment.RunAdminAsync(builder, args[0], timeout.Token);
        Console.WriteLine("Comando administrativo concluído.");
    }
    catch (Exception exception)
    {
        var code = exception is MySqlConnector.MySqlException mysql ? $" {mysql.Number}" : "";
        Console.Error.WriteLine($"Falha administrativa ({exception.GetType().Name}{code}).");
        Environment.ExitCode = 1;
    }
    return;
}

var homologation = builder.Environment.IsEnvironment("Homologation");
if (homologation)
{
    try
    {
        HomologationEnvironment.Configure(builder);
    }
    catch (Exception exception)
    {
        Console.Error.WriteLine($"Configuração de homologação inválida ({exception.GetType().Name}).");
        Environment.ExitCode = 1;
        return;
    }
}

if (builder.Configuration.GetValue<bool>("RecebimentoPix:Habilitado"))
{
    var webhookCa = builder.Configuration["RecebimentoPix:WebhookCaPath"] ?? "";
    builder.WebHost.ConfigureKestrel(kestrel => kestrel.ConfigureHttpsDefaults(https =>
    {
        https.ClientCertificateMode = Microsoft.AspNetCore.Server.Kestrel.Https.ClientCertificateMode.AllowCertificate;
        https.ClientCertificateValidation = (certificate, _, _) => RecebimentoPixMtlsMiddleware.Confiavel(certificate, webhookCa);
    }));
}

// O handler abaixo registra falhas de forma controlada. O middleware não deve
// registrar antes dele a exceção bruta, que pode conter uma chave Pix inválida.
builder.Logging.AddFilter("Microsoft.AspNetCore.Diagnostics.ExceptionHandlerMiddleware", LogLevel.None);

builder.Services.AddControllers().ConfigureApiBehaviorOptions(options =>
{
    var current = options.InvalidModelStateResponseFactory;
    options.InvalidModelStateResponseFactory = context =>
        context.ActionDescriptor is Microsoft.AspNetCore.Mvc.Controllers.ControllerActionDescriptor action
            && action.ControllerTypeInfo.AsType() == typeof(API.Controllers.ContaSegurancaController)
        ? new Microsoft.AspNetCore.Mvc.BadRequestObjectResult(new { mensagem = "Verifique os dados informados." })
        : current(context);
});
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer<BearerSecuritySchemeTransformer>();
    options.AddOperationTransformer<AuthorizationOperationTransformer>();
});
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

var jwtOptions = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
jwtOptions.Validate();
builder.Services.AddScoped<VerificarSessaoJwt>();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.EventsType = typeof(VerificarSessaoJwt);
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtOptions.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero,
            NameClaimType = "name",
            RoleClaimType = "role"
        };
    });
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();
builder.Services.AddScoped<IAuthorizationHandler, IndicacaoOwnerOrAdminHandler>();
builder.Services.AddScoped<IAuthorizationHandler, VistoriaOwnerOrAdminHandler>();
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy(AuthorizationPolicies.Administrador, policy =>
    {
        policy.RequireAuthenticatedUser();
        policy.RequireRole(AuthorizationRoles.Administrador);
        policy.RequireAssertion(context => CurrentUserClaims.TryGetUserId(context.User, out _));
    });
    options.AddPolicy(AuthorizationPolicies.IndicacaoOwnerOrAdmin, policy =>
    {
        policy.RequireAuthenticatedUser();
        policy.AddRequirements(new IndicacaoOwnerOrAdminRequirement());
    });
    options.AddPolicy(AuthorizationPolicies.VistoriaOwnerOrAdmin, policy =>
    {
        policy.RequireAuthenticatedUser();
        policy.AddRequirements(new VistoriaOwnerOrAdminRequirement());
    });
});

builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddScoped<Infrastructure.Repositories.ContaMySqlStore>();
builder.Services.AddScoped<Application.Relatorios.IRelatorioOperacionalStore, Infrastructure.Repositories.RelatorioOperacionalMySqlStore>();
builder.Services.AddRecebimentoPix(builder.Configuration);
#if PIX_SMOKE
PixSmokeHarness.Configure(builder);
if (pixCommand)
{
    try
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
        await using var harness = builder.Build();
        await PixSmokeHarness.ReceberAsync(harness.Services, timeout.Token);
        Console.WriteLine("Recebimento fictício processado.");
    }
    catch (Exception exception)
    {
        Console.Error.WriteLine($"Simulação falhou ({exception.GetType().Name}).");
        Environment.ExitCode = 1;
    }
    return;
}
#endif
ConfiguracaoEmail.Adicionar(builder);
builder.Services.AddHostedService<RecebimentoPixVistoriaWorker>();
var cashbackPreparacao=builder.Configuration.GetSection("CashbackPagamentoPreparacaoWorker").Get<CashbackPreparacaoOptions>() ?? new();
cashbackPreparacao.Validar();
builder.Services.AddSingleton(cashbackPreparacao);
builder.Services.AddHostedService<CashbackPagamentoPreparacaoWorker>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("seguranca-conta", context =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            { PermitLimit = 8, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("referral-link", context =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            { PermitLimit=10,Window=TimeSpan.FromMinutes(1),QueueLimit=0 }));
    options.OnRejected = (context, _) =>
    {
        context.HttpContext.Response.Headers.CacheControl = "no-store";
        context.HttpContext.Response.Headers["Referrer-Policy"] = "no-referrer";
        if (context.Lease.TryGetMetadata(System.Threading.RateLimiting.MetadataName.RetryAfter, out var retryAfter))
            context.HttpContext.Response.Headers.RetryAfter =
                Math.Ceiling(retryAfter.TotalSeconds).ToString(System.Globalization.CultureInfo.InvariantCulture);
        return ValueTask.CompletedTask;
    };
    options.AddPolicy("payment-link", context =>
    System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
        { PermitLimit = 30, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
var processamentoWorkerOptions = builder.Configuration
    .GetSection(PagamentoPixProcessamentoWorkerOptions.SectionName)
    .Get<PagamentoPixProcessamentoWorkerOptions>() ?? new PagamentoPixProcessamentoWorkerOptions();
processamentoWorkerOptions.Validate();
builder.Services.Configure<PagamentoPixProcessamentoWorkerOptions>(
    builder.Configuration.GetSection(PagamentoPixProcessamentoWorkerOptions.SectionName));
builder.Services.AddHostedService<PagamentoPixProcessamentoWorker>();
builder.Services.AddScoped<IIndicacaoService, IndicacaoService>();
builder.Services.AddScoped<IUsuarioService, IndicA2.Application.Services.UsuarioService>();
builder.Services.AddScoped<IDadosPixService, DadosPixService>();
builder.Services.AddScoped<IPagamentoVistoriaService, PagamentoVistoriaService>();
builder.Services.AddScoped<IVistoriaService, VistoriaService>();
builder.Services.AddScoped<IPrecificacaoService, PrecificacaoService>();
builder.Services.AddScoped<ICashbackService, CashbackService>();
builder.Services.AddScoped<IPagamentoPixService, PagamentoPixService>();
builder.Services.AddScoped<IPagamentoPixEnvioService, PagamentoPixEnvioService>();
builder.Services.AddScoped<IPagamentoPixReconciliacaoService, PagamentoPixReconciliacaoService>();
builder.Services.AddScoped<IPagamentoPixAplicacaoResultadoService, PagamentoPixAplicacaoResultadoService>();
builder.Services.AddScoped<IPagamentoPixProcessamentoService, PagamentoPixProcessamentoService>();
builder.Services.AddScoped<IAuthService, AuthService>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseMiddleware<RecebimentoPixMtlsMiddleware>();
app.UseRateLimiter();
app.Use(async (context,next)=>
{
    if(API.Controllers.ContaSegurancaController.Protege(context.Request.Path) || context.Request.Path.StartsWithSegments("/api/public/indicacoes") || context.Request.Path.StartsWithSegments("/api/minha-conta") || context.Request.Path.StartsWithSegments("/api/notificacoes") || context.Request.Path.StartsWithSegments("/api/admin/jornada"))
    { context.Response.Headers.CacheControl="no-store"; context.Response.Headers["Referrer-Policy"]="no-referrer"; }
    if((context.Request.Path.StartsWithSegments("/api/minha-conta") || context.Request.Path.StartsWithSegments("/api/notificacoes")) && context.Request.Query.Count>0)
    { context.Response.StatusCode=StatusCodes.Status404NotFound; return; }
    await next();
});
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapOperationalEndpoints();
if (homologation)
    app.UseHomologationWeb();

app.Run();

public partial class Program;
