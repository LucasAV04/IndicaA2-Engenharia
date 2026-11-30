using Domain.Exceptions;
using Domain.Exceptions.Usuario;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace API.ExceptionHandling;

public sealed class GlobalExceptionHandler(
    ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var (status, title, detail) = exception switch
        {
            VistoriaLegadaSemPrecificacaoException => (
                StatusCodes.Status409Conflict,
                "Vistoria legada sem precificação",
                "Esta vistoria precisa de regularização administrativa futura antes de criar um pagamento."),
            PrecificacaoException p => (
                p.Codigo == "tipo_ausente" ? 404 : 409,
                "Configuração de precificação",
                p.Codigo switch
                {
                    "preco_ausente" => "Configure um preço ativo para o tipo antes de criar ou simular a vistoria.",
                    "tipo_inativo" => "Selecione um tipo de planta ativo.",
                    "tipo_ausente" => "Tipo de planta não encontrado.",
                    "nome_duplicado" => "Já existe um tipo com esse nome.",
                    "desative_preco_primeiro" => "Desative primeiro o preço ativo deste tipo.",
                    _ => "A versão foi alterada. Atualize o histórico antes de publicar."
                }),
            CashbackNaoEncontradoException => (
                StatusCodes.Status404NotFound,
                "Cashback não encontrado",
                exception.Message),
            PagamentoVistoriaNaoEncontradoException => (
                StatusCodes.Status404NotFound,
                "Pagamento da vistoria não encontrado",
                exception.Message),
            PagamentoPixNaoEncontradoException => (
                StatusCodes.Status404NotFound,
                "Pagamento Pix não encontrado",
                exception.Message),
            CodigoIndicacaoNaoEncontradoException => (
                StatusCodes.Status404NotFound,
                "Código de indicação não encontrado",
                exception.Message),
            IndicacaoNaoEncontradaException => (
                StatusCodes.Status404NotFound,
                "Indicação não encontrada",
                exception.Message),
            VistoriaNaoEncontradaException => (
                StatusCodes.Status404NotFound,
                "Vistoria não encontrada",
                exception.Message),
            UsuarioNaoEncontradoException => (
                StatusCodes.Status404NotFound,
                "Usuário não encontrado",
                exception.Message),
            CredenciaisInvalidasException => (
                StatusCodes.Status401Unauthorized,
                "Credenciais inválidas",
                exception.Message),
            UsuarioSemAcessoException => (
                StatusCodes.Status403Forbidden,
                "Acesso negado",
                exception.Message),
            DomainException => (
                StatusCodes.Status422UnprocessableEntity,
                "Regra de domínio violada",
                "Atualize o registro ou revise os dados informados."),
            ArgumentException => (
                StatusCodes.Status400BadRequest,
                "Requisição inválida",
                "Revise os campos informados."),
            _ => (
                StatusCodes.Status500InternalServerError,
                "Erro interno do servidor",
                "Ocorreu um erro inesperado ao processar a solicitação.")
        };

        var path = httpContext.Request.Path;
        var codigo = exception switch
        {
            PrecificacaoException p => "precificacao_" + p.Codigo,
            VistoriaLegadaSemPrecificacaoException => "pagamento_vistoria_legada",
            CashbackJaExisteException => "cashback_duplicado",
            DomainException regra => regra.CodigoOperacional,
            _ => null
        };
        if (codigo == "usuario_email_em_uso" && !path.StartsWithSegments("/api/usuarios")) codigo = null;
        if (API.Controllers.ContaSegurancaController.Protege(path) || path.StartsWithSegments("/api/admin/relatorios") || path.StartsWithSegments("/api/public/indicacoes") || path.StartsWithSegments("/api/minha-conta") || path.StartsWithSegments("/api/notificacoes") || path.StartsWithSegments("/api/admin/jornada"))
        {
            if (exception is KeyNotFoundException) status=StatusCodes.Status404NotFound;
            if (exception is UnauthorizedAccessException) status=StatusCodes.Status401Unauthorized;
            detail="Não foi possível concluir a operação. Confira os dados e tente novamente.";
            logger.LogWarning("Falha segura de jornada: {Tipo}; {Status}",exception.GetType().Name,status);
            httpContext.Response.StatusCode=status;
            httpContext.Response.Headers.CacheControl="no-store";
            httpContext.Response.Headers["Referrer-Policy"]="no-referrer";
            var seguro = new ProblemDetails { Status=status,Title="Operação indisponível",Detail=detail };
            if (!API.Controllers.ContaSegurancaController.Protege(path)) ErrosOperacionais.Aplicar(seguro, codigo);
            await httpContext.Response.WriteAsJsonAsync(seguro,cancellationToken);
            return true;
        }
        if (path.StartsWithSegments("/api/cobrancas-pix-vistoria") || path.StartsWithSegments("/api/public/cobranca-pix-vistoria") || path.StartsWithSegments("/api/webhooks/efi"))
        {
            detail = "Não foi possível concluir a operação de recebimento Pix.";
            logger.LogWarning("Falha segura de recebimento Pix: {Tipo}; {Status}", exception.GetType().Name, status);
        }
        else if (path.StartsWithSegments("/api/precos-vistoria") || path.StartsWithSegments("/api/tipos-planta") || path.StartsWithSegments("/api/vistorias") || path.StartsWithSegments("/api/pagamentos-vistoria"))
        {
            if (exception is not (PrecificacaoException or VistoriaLegadaSemPrecificacaoException))
                detail = status < 500 ? "Verifique os campos e o estado da configuração de precificação." : "Não foi possível concluir a operação.";
            logger.LogWarning("Falha de vistoria/precificação: {Tipo}, status {Status}.", exception.GetType().Name, status);
        }
        else if (httpContext.Request.Path.Value?.Contains("/dados-pix", StringComparison.OrdinalIgnoreCase) == true)
        {
            detail = "Não foi possível concluir a operação de Dados Pix. Verifique o tipo e o formato da chave.";
            logger.LogWarning("Falha de Dados Pix: {Tipo}, status {Status}.", exception.GetType().Name, status);
        }
        else if (status >= StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Erro inesperado durante o processamento da solicitação.");
        }
        else
        {
            logger.LogWarning(exception, "Falha tratada durante o processamento da solicitação.");
        }

        var problemDetails = new ProblemDetails
        {
            Status = status,
            Title = title,
            Detail = detail,
            Type = $"https://httpstatuses.com/{status}"
        };

        ErrosOperacionais.Aplicar(problemDetails, codigo);
        httpContext.Response.StatusCode = status;
        await httpContext.Response.WriteAsJsonAsync(problemDetails, cancellationToken);

        return true;
    }
}
