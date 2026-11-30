using System.Text.Json;
using API.ExceptionHandling;
using Domain.Exceptions;
using Domain.Exceptions.Usuario;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace API.Tests.ExceptionHandling;

public sealed class GlobalExceptionHandlerTests
{
    [Fact]
    public async Task TryHandleAsync_QuandoIndicacaoNaoForEncontrada_DeveRetornarProblemDetails404()
    {
        var context = CriarContexto();
        var handler = CriarHandler();

        var tratado = await handler.TryHandleAsync(
            context,
            new IndicacaoNaoEncontradaException(),
            CancellationToken.None);

        Assert.True(tratado);
        Assert.Equal(StatusCodes.Status404NotFound, context.Response.StatusCode);
        var problemDetails = await LerProblemDetailsAsync(context);
        Assert.Equal(StatusCodes.Status404NotFound, problemDetails.Status);
    }

    [Fact]
    public async Task TryHandleAsync_QuandoCashbackNaoForEncontrado_DeveRetornarProblemDetails404()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        await CriarHandler().TryHandleAsync(context, new CashbackNaoEncontradoException(), CancellationToken.None);

        Assert.Equal(StatusCodes.Status404NotFound, context.Response.StatusCode);
    }

    [Fact]
    public async Task TryHandleAsync_QuandoPagamentoVistoriaNaoForEncontrado_DeveRetornarProblemDetails404()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        await CriarHandler().TryHandleAsync(context, new PagamentoVistoriaNaoEncontradoException(), CancellationToken.None);

        Assert.Equal(StatusCodes.Status404NotFound, context.Response.StatusCode);
    }

    [Fact]
    public async Task TryHandleAsync_QuandoCodigoIndicacaoNaoForEncontrado_DeveRetornarProblemDetails404()
    {
        var context = CriarContexto();

        var tratado = await CriarHandler().TryHandleAsync(
            context,
            new CodigoIndicacaoNaoEncontradoException(),
            CancellationToken.None);

        Assert.True(tratado);
        Assert.Equal(StatusCodes.Status404NotFound, context.Response.StatusCode);
        var problemDetails = await LerProblemDetailsAsync(context);
        Assert.Equal("Código de indicação não encontrado", problemDetails.Title);
    }

    [Fact]
    public async Task TryHandleAsync_QuandoRegraDeDominioForViolada_DeveRetornarProblemDetails422()
    {
        var context = CriarContexto();
        var handler = CriarHandler();

        var tratado = await handler.TryHandleAsync(
            context,
            new DomainException("A operação não é permitida."),
            CancellationToken.None);

        Assert.True(tratado);
        Assert.Equal(StatusCodes.Status422UnprocessableEntity, context.Response.StatusCode);
        var problemDetails = await LerProblemDetailsAsync(context);
        Assert.Equal(StatusCodes.Status422UnprocessableEntity, problemDetails.Status);
    }

    [Fact]
    public async Task TryHandleAsync_QuandoVistoriaNaoForEncontrada_DeveRetornarProblemDetails404()
    {
        var context = CriarContexto();
        var handler = CriarHandler();

        var tratado = await handler.TryHandleAsync(
            context,
            new VistoriaNaoEncontradaException(),
            CancellationToken.None);

        Assert.True(tratado);
        Assert.Equal(StatusCodes.Status404NotFound, context.Response.StatusCode);
        var problemDetails = await LerProblemDetailsAsync(context);
        Assert.Equal("Vistoria não encontrada", problemDetails.Title);
    }

    [Fact]
    public async Task TryHandleAsync_QuandoUsuarioNaoForEncontrado_DeveRetornarProblemDetails404()
    {
        var context = CriarContexto();
        var handler = CriarHandler();

        var tratado = await handler.TryHandleAsync(
            context,
            new UsuarioNaoEncontradoException(),
            CancellationToken.None);

        Assert.True(tratado);
        Assert.Equal(StatusCodes.Status404NotFound, context.Response.StatusCode);
        var problemDetails = await LerProblemDetailsAsync(context);
        Assert.Equal("Usuário não encontrado", problemDetails.Title);
    }

    [Fact]
    public async Task TryHandleAsync_QuandoCredenciaisForemInvalidas_DeveRetornar401()
    {
        var context = CriarContexto();
        await CriarHandler().TryHandleAsync(context, new CredenciaisInvalidasException(), CancellationToken.None);
        Assert.Equal(StatusCodes.Status401Unauthorized, context.Response.StatusCode);
    }

    [Fact]
    public async Task TryHandleAsync_QuandoUsuarioSemAcesso_DeveRetornar403()
    {
        var context = CriarContexto();
        await CriarHandler().TryHandleAsync(context, new UsuarioSemAcessoException(), CancellationToken.None);
        Assert.Equal(StatusCodes.Status403Forbidden, context.Response.StatusCode);
    }

    [Theory]
    [InlineData("vistoria_conclusao_pagamento_pendente", "O pagamento ainda não foi confirmado", null)]
    [InlineData("dados_pix_chave", "Confira se a nova chave Pix", "chavePix")]
    [InlineData("indicacao_vistoria_incompativel", "A vistoria selecionada pertence", "vistoriaId")]
    public async Task BloqueioConhecidoPublicaSomenteDadosControlados(string codigo, string mensagem, string? campo)
    {
        var context = CriarContexto();
        context.Request.Path = "/api/minha-conta/dados-pix";
        await CriarHandler().TryHandleAsync(context, new DomainException("segredo-ficticio", codigo), default);
        var problema = await LerProblemDetailsAsync(context);
        Assert.Equal(422, problema.Status);
        Assert.StartsWith(mensagem, problema.Detail);
        Assert.Equal(codigo, Assert.IsType<JsonElement>(problema.Extensions["code"]).GetString());
        if (campo is not null)
            Assert.True(Assert.IsType<JsonElement>(problema.Extensions["errors"]).TryGetProperty(campo, out _));
    }

    [Fact]
    public async Task FalhaTecnicaNaoRetornaCodigoNemExcecao()
    {
        var context = CriarContexto();
        context.Request.Path = "/api/vistorias/ficticia/concluir";
        await CriarHandler().TryHandleAsync(context, new InvalidOperationException("segredo-ficticio"), default);
        var problema = await LerProblemDetailsAsync(context);
        Assert.Equal(500, problema.Status);
        Assert.DoesNotContain("segredo-ficticio", problema.Detail);
        Assert.False(problema.Extensions.ContainsKey("code"));
    }

    [Theory]
    [InlineData("/api/auth/esqueci-senha")]
    [InlineData("/api/minha-conta")]
    public async Task RotaDeContaNaoRevelaConflitoDeEmail(string caminho)
    {
        var context = CriarContexto();
        context.Request.Path = caminho;
        await CriarHandler().TryHandleAsync(context, new UsuarioJaExisteException(), default);
        var problema = await LerProblemDetailsAsync(context);
        Assert.False(problema.Extensions.ContainsKey("code"));
        Assert.DoesNotContain("Já existe um usuário", problema.Detail);
    }

    [Theory]
    [InlineData("realizar", "vistoria_realizar_cancelada", "Não foi possível marcar a vistoria como realizada porque ela foi cancelada. Somente vistorias agendadas podem ser marcadas como realizadas. Atualize a lista para consultar a situação.")]
    [InlineData("realizar", "vistoria_realizar_concluida", "Não foi possível marcar a vistoria como realizada porque ela já foi concluída. Somente vistorias agendadas podem ser marcadas como realizadas. Atualize a lista para consultar a conclusão.")]
    [InlineData("cancelar", "vistoria_cancelar_realizada", "Não foi possível cancelar a vistoria porque ela já foi realizada. Somente vistorias agendadas podem ser canceladas. Atualize a lista para consultar a situação.")]
    [InlineData("cancelar", "vistoria_cancelar_concluida", "Não foi possível cancelar a vistoria porque ela já foi concluída. Somente vistorias agendadas podem ser canceladas. Atualize a lista para consultar a conclusão.")]
    [InlineData("concluir", "vistoria_conclusao_vinculo", "A indicação vinculada é incompatível com a vistoria. Confira o vínculo em Indicações antes de concluir.")]
    public async Task BloqueioDeVistoriaPreservaStatusCodigoEOrientacao(string acao, string codigo, string mensagem)
    {
        var context = CriarContexto();
        context.Request.Path = "/api/vistorias/ficticia/" + acao;
        await CriarHandler().TryHandleAsync(context, new DomainException("detalhe interno", codigo), default);
        var problema = await LerProblemDetailsAsync(context);
        Assert.Equal(422, context.Response.StatusCode);
        Assert.Equal(codigo, Assert.IsType<JsonElement>(problema.Extensions["code"]).GetString());
        Assert.Equal(mensagem, problema.Detail);
    }

    private static DefaultHttpContext CriarContexto()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        return context;
    }

    private static GlobalExceptionHandler CriarHandler() => new(NullLogger<GlobalExceptionHandler>.Instance);

    private static async Task<ProblemDetails> LerProblemDetailsAsync(DefaultHttpContext context)
    {
        context.Response.Body.Position = 0;
        return (await JsonSerializer.DeserializeAsync<ProblemDetails>(context.Response.Body))!;
    }
}
