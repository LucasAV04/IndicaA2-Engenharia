using Microsoft.AspNetCore.Mvc;

namespace API.ExceptionHandling;

internal static class ErrosOperacionais
{
    public static void Aplicar(ProblemDetails problema, string? codigo)
    {
        var mensagem = codigo switch
        {
            "vistoria_conclusao_nao_realizada" => "A vistoria ainda não está marcada como realizada. Registre a realização antes de concluir.",
            "vistoria_conclusao_cancelada" => "A vistoria foi cancelada e não pode ser concluída. Atualize a lista para consultar a situação atual.",
            "vistoria_conclusao_pagamento_ausente" => "A vistoria não possui pagamento vinculado. Consulte Pagamentos de vistoria antes de concluir.",
            "vistoria_conclusao_pagamento_pendente" => "O pagamento ainda não foi confirmado. Consulte o pagamento vinculado e aguarde a confirmação antes de concluir.",
            "vistoria_conclusao_pagamento_cancelado" => "O pagamento vinculado foi cancelado. Consulte Pagamentos de vistoria para verificar o registro antes de concluir.",
            "vistoria_conclusao_vinculo" => "A indicação vinculada é incompatível com a vistoria. Confira o vínculo em Indicações antes de concluir.",
            "vistoria_conclusao_valor" => "O valor confirmado diverge do valor registrado na vistoria. Encaminhe para conferência financeira antes de concluir.",
            "vistoria_conclusao_legada" => "A vistoria legada precisa de regularização financeira antes da conclusão com cashback. Encaminhe para conferência administrativa.",
            "vistoria_conclusao_revisao" => "O pagamento vinculado está em revisão financeira. Consulte a cobrança e aguarde a conferência antes de concluir.",
            "vistoria_conclusao_indicacao" => "A indicação vinculada está em um estado incompatível com a conclusão. Atualize a lista e confira a indicação.",
            "vistoria_conclusao_cashback_valor" => "O valor do cashback não pode ser registrado. Encaminhe a vistoria para conferência financeira.",
            "vistoria_conclusao_cashback_conflito" => "O cashback existente diverge da conclusão. Consulte Cashbacks e encaminhe o caso para conferência financeira.",
            "vistoria_realizar_cancelada" => "Não foi possível marcar a vistoria como realizada porque ela foi cancelada. Somente vistorias agendadas podem ser marcadas como realizadas. Atualize a lista para consultar a situação.",
            "vistoria_realizar_concluida" => "Não foi possível marcar a vistoria como realizada porque ela já foi concluída. Somente vistorias agendadas podem ser marcadas como realizadas. Atualize a lista para consultar a conclusão.",
            "vistoria_cancelar_realizada" => "Não foi possível cancelar a vistoria porque ela já foi realizada. Somente vistorias agendadas podem ser canceladas. Atualize a lista para consultar a situação.",
            "vistoria_cancelar_concluida" => "Não foi possível cancelar a vistoria porque ela já foi concluída. Somente vistorias agendadas podem ser canceladas. Atualize a lista para consultar a conclusão.",
            "indicacao_pessoa_ausente" => "Vincule primeiro a pessoa indicada para selecionar uma vistoria.",
            "indicacao_vistoria_incompativel" => "A vistoria selecionada pertence a outra pessoa. Escolha uma vistoria da pessoa vinculada à indicação.",
            "indicacao_autoindicacao" => "Selecione uma pessoa diferente de quem fez a indicação.",
            "indicacao_codigo_incompativel" => "O código não corresponde à pessoa que fez a indicação. Confira o usuário indicador e o código informado.",
            "indicacao_pessoa_ja_vinculada" => "A indicação já tem uma pessoa vinculada. Atualize a lista para consultar o vínculo.",
            "indicacao_vistoria_ja_vinculada" => "A indicação já tem uma vistoria vinculada. Atualize a lista para consultar o vínculo.",
            "indicacao_cancelada" => "A indicação foi cancelada e não pode receber uma vistoria. Atualize a lista para consultar a situação.",
            "indicacao_cancelamento_concluida" => "Não foi possível cancelar a indicação porque a vistoria foi concluída. Consulte a vistoria vinculada.",
            "pagamento_duplicado" => "Já existe um pagamento para esta vistoria. Consulte o registro em Pagamentos de vistoria antes de prosseguir.",
            "pagamento_cancelamento_estado" => "Somente pagamentos pendentes podem ser cancelados. Atualize a lista e consulte o pagamento.",
            "pagamento_cancelamento_confirmado" => "O pagamento foi confirmado e não pode ser cancelado. Consulte o registro antes de agir.",
            "pagamento_cancelamento_remocao" => "O cancelamento depende da confirmação de remoção da cobrança. Consulte a cobrança vinculada e aguarde a confirmação.",
            "cobranca_pagamento_estado" => "A cobrança exige um pagamento pendente. Atualize a lista e confira a situação do pagamento.",
            "cobranca_link_indisponivel" => "Não foi possível gerar o link no estado atual da cobrança. Atualize a lista e consulte a cobrança.",
            "cashback_indicacao_ausente" => "O pagamento não possui indicação vinculada à vistoria. Confira a indicação e a vistoria antes de preparar o cashback.",
            "cashback_jornada_incompativel" => "O cashback não corresponde à jornada financeira registrada. Consulte o pagamento e a indicação antes de prosseguir.",
            "vistoria_tipo_obrigatorio" => "Selecione um tipo de planta ativo no catálogo antes de cadastrar a vistoria.",
            "indicacao_termo" => "Leia e aceite o termo vigente antes de enviar a indicação. Se o termo mudou, recarregue a página.",
            "relatorio_filtro" => "Confira o período, o tipo de relatório e os filtros antes de tentar novamente.",
            "relatorio_limite" => "Reduza o período ou refine os filtros para exportar até 5.000 registros.",
            "precificacao_preco_ausente" => "Configure um preço ativo para o tipo de planta antes de criar ou simular a vistoria.",
            "precificacao_tipo_inativo" => "Selecione um tipo de planta ativo ou confira o catálogo.",
            "precificacao_tipo_ausente" => "O tipo de planta não foi encontrado. Atualize o catálogo e selecione novamente.",
            "precificacao_nome_duplicado" => "Já existe um tipo com esse nome. Consulte o catálogo ou use um nome diferente.",
            "precificacao_desative_preco_primeiro" => "Desative o preço ativo na Tabela de preços antes de desativar o tipo de planta.",
            "precificacao_versao_conflitante" => "A versão do preço mudou. Atualize o histórico antes de continuar.",
            "pagamento_vistoria_legada" => "Esta vistoria legada precisa de regularização administrativa antes de criar um pagamento. Encaminhe o caso para conferência.",
            "dados_pix_tipo" => "Selecione um tipo de chave Pix válido.",
            "dados_pix_chave" => "Confira se a nova chave Pix tem o formato do tipo selecionado e digite-a novamente.",
            "usuario_email_em_uso" => "Já existe um usuário com este e-mail. Localize o cadastro antes de criar outro ou informe outro endereço.",
            "cashback_cancelamento_estado" => "O estado atual do cashback impede o cancelamento. Atualize a lista e consulte o registro.",
            "cashback_estado" => "O estado atual do cashback impede esta operação. Atualize a lista e confira as ações disponíveis.",
            "cashback_pagamento_pendente" => "O cashback exige pagamento confirmado. Consulte o pagamento vinculado e aguarde a confirmação.",
            "cashback_duplicado" => "Já existe um cashback para este pagamento. Consulte o registro existente.",
            _ => null
        };
        if (mensagem is null) return;

        problema.Detail = mensagem;
        problema.Extensions["code"] = codigo;
        var campo = codigo switch
        {
            "indicacao_vistoria_incompativel" => "vistoriaId",
            "indicacao_autoindicacao" => "usuarioIndicadoId",
            "indicacao_codigo_incompativel" => "codigoIndicacaoUsado",
            "vistoria_tipo_obrigatorio" => "tipoPlantaId",
            "indicacao_termo" => "consentimento",
            "usuario_email_em_uso" => "email",
            "dados_pix_tipo" => "tipoChavePix",
            "dados_pix_chave" => "chavePix",
            _ => null
        };
        if (campo is not null)
            problema.Extensions["errors"] = new Dictionary<string, string[]> { [campo] = [mensagem] };
    }
}
