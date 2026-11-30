#if PIX_SMOKE
using System.Security.Cryptography;
using System.Text;
using Application.Recebimentos;
using Infrastructure.Database;
using Infrastructure.Security;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace API.Homologation;

internal static class PixSmokeHarness
{
    internal const string Project = "indicaa2-pix-smoke";
    internal const string Conteudo = "INDICAA2 DEMO SEM VALOR - NAO PAGUE";

    internal static void Configure(WebApplicationBuilder builder)
    {
        var config = builder.Configuration;
        if (!builder.Environment.IsEnvironment("Homologation")
            || !config.GetValue<bool>("PixSmoke:Enabled")
            || config["PublicWeb:BaseUrl"] != "https://localhost:19443"
            || !File.Exists("/run/secrets/disposable-owner")
            || File.ReadAllText("/run/secrets/disposable-owner") != Project
            || config.GetValue<bool>("Email:Habilitado")
            || config.GetValue<bool>("Email:Worker:Habilitado"))
            throw new InvalidOperationException("O simulador exige o perfil Pix descartável.");

        HomologationEnvironment.Validate(config);
        builder.Services.RemoveAll<RecebimentoPixOptions>();
        builder.Services.AddSingleton(new RecebimentoPixOptions
        {
            Habilitado = true,
            UrlPublica = "https://localhost:19443"
        });
        builder.Services.RemoveAll<CobrancaPixProtector>();
        builder.Services.AddSingleton(_ => new CobrancaPixProtector(config["Homologation:ChargeKey"]!));
        builder.Services.RemoveAll<ICobrancaPixVistoriaProvider>();
        builder.Services.AddSingleton(sp => new Provider(sp.GetRequiredService<TimeProvider>()));
        builder.Services.AddSingleton<ICobrancaPixVistoriaProvider>(sp => sp.GetRequiredService<Provider>());
    }

    internal static async Task ReceberAsync(IServiceProvider services, CancellationToken ct)
    {
        await using var scope = services.CreateAsyncScope();
        var scoped = scope.ServiceProvider;
        await using var connection = scoped.GetRequiredService<MySqlConnectionFactory>().Create();
        await connection.OpenAsync(ct);
        using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT txid, valor, provider_criado_em FROM cobrancas_pix_vistoria
            WHERE status IN (2, 5) ORDER BY created_at DESC LIMIT 2
            """;
        EventoPix evento;
        await using (var reader = await command.ExecuteReaderAsync(ct))
        {
            if (!await reader.ReadAsync(ct) || reader.IsDBNull(2))
                throw new InvalidOperationException("Gere uma cobrança ativa antes da simulação.");

            var txid = reader.GetString(0);
            var hash = Convert.ToHexString(SHA256.HashData(Encoding.ASCII.GetBytes(txid)))[..11];
            var horario = DateTime.SpecifyKind(reader.GetDateTime(2), DateTimeKind.Utc);
            evento = RecebimentoPixValidacao.Canonicalizar(new("E00000000202601010000" + hash, txid, reader.GetDecimal(1), horario));
            if (await reader.ReadAsync(ct))
                throw new InvalidOperationException("A demonstração exige exatamente uma cobrança ativa ou confirmada.");
        }

        scoped.GetRequiredService<Provider>().Recebimento = evento;
        var inbox = scoped.GetRequiredService<IRecebimentoPixWebhookStore>();
        await inbox.PersistirAsync([evento], ct);
        var candidatos = scoped.GetRequiredService<IRecebimentoPixCandidatoStore>();
        var processador = scoped.GetRequiredService<IRecebimentoPixProcessamentoService>();
        foreach (var id in await candidatos.EventosAsync(20, ct))
            await processador.ProcessarEventoAsync(id, ct);

        using var confirmado = connection.CreateCommand();
        confirmado.CommandText = "SELECT COUNT(*) FROM cobrancas_pix_vistoria WHERE txid=@txid AND status=5";
        confirmado.Parameters.AddWithValue("@txid", evento.Txid);
        if (Convert.ToInt64(await confirmado.ExecuteScalarAsync(ct)) != 1)
            throw new InvalidOperationException("Recebimento fictício ainda não confirmado.");
    }

    private sealed class Provider(TimeProvider clock) : ICobrancaPixVistoriaProvider
    {
        public EventoPix? Recebimento { get; set; }

        public Task<ResultadoCobrancaProvider> CriarAsync(string txid, decimal valor, int expiracaoSegundos, CancellationToken ct) =>
            Task.FromResult(new ResultadoCobrancaProvider(SituacaoCobrancaProvider.Ativa, "simulacao",
                txid, valor, clock.GetUtcNow().UtcDateTime, expiracaoSegundos, 0, Conteudo));

        public Task<ResultadoCobrancaProvider> ConsultarAsync(string txid, CancellationToken ct) =>
            Task.FromResult(new ResultadoCobrancaProvider(SituacaoCobrancaProvider.Indeterminada, "simulacao"));
        public Task<ResultadoCobrancaProvider> RemoverAsync(string txid, CancellationToken ct) =>
            Task.FromResult(new ResultadoCobrancaProvider(SituacaoCobrancaProvider.Removida, "simulacao", txid));
        public Task<ResultadoConsultaPix> ConsultarRecebimentoAsync(string endToEndId, CancellationToken ct) =>
            Task.FromResult<ResultadoConsultaPix>(Recebimento?.EndToEndId == endToEndId ? Recebimento : null);
        public Task<bool> ConfigurarWebhookAsync(CancellationToken ct) => Task.FromResult(false);
        public Task<bool> ConsultarWebhookAsync(CancellationToken ct) => Task.FromResult(false);
    }
}
#endif
