# Implementações

## Homologação operacional conteinerizada

O Compose usa Kestrel para servir React e API sob HTTPS local, MySQL 8.0 privado e comandos administrativos separados para schema e primeiro administrador. O readiness exige o journal completo e confere os hashes. Os processos de homologação rejeitam configuração Efí e workers ativos. Consulte [Homologação operacional](HomologacaoOperacional.md) para os procedimentos de operação e recuperação.


## PR #38 — destinatários e recuperação pública após reload (2026-10-05)

- Criação calculada da vistoria notifica `Vistoria.UsuarioId` na mesma transação do snapshot, inclusive sem indicação. O vínculo notifica a indicadora; ambos usam referência da vistoria e chave única por tipo/referência/destinatário, sem PII.
- Liquidação confirmada notifica indicadora, indicada validada contra a proprietária da vistoria e administração na mesma transação de Pix, Cashback e indicação. Falha confirmada não gera CashbackPago. Falha de inserção da notificação da indicada reverte inclusive o evento já inserido para a indicadora.
- Captação pública persiste apenas chave idempotente e protocolo em `sessionStorage`, por código Trim/uppercase. A chave é gravada antes do POST e reutilizada após erro de rede/reload. Sucesso restaurado mantém formulário oculto; somente “Cadastrar outra indicação” limpa esse estado e inicia formulário vazio, com consentimento desmarcado. Sem localStorage ou persistência de nome/telefone/consentimento.
- Cobertura acrescentada: proprietária sem indicação; vínculo posterior sem duplicação; rollback por FK na inserção da notificação; aplicações concorrentes; remount com protocolo; resposta perdida e retry com a mesma chave; códigos isolados. Asserções anteriores preservadas, exceto expectativa de formulário reaparecer após sucesso, substituída pelo comportamento corrigido.
- Validação desta correção: build aprovado, 0 erros/4 warnings preexistentes de nulabilidade (84,64s). Primeira tentativa foi bloqueada pelo sandbox ao ler NuGet.Config antes da compilação; repetida com acesso autorizado, sem mudança de configuração. Direcionados **423/423** (100 Domain, 98 Application, 92 Infrastructure incluindo os seis preflight, 133 API); suíte rápida **838/838** (173/227/163/275), zero falhos/ignorados. Frontend lint/build aprovados, **106/106** em cinco arquivos (51,92s), dois avisos preexistentes Zod/Rollup.
- MySQL oficial **255/255 em 20 classes**, zero falhos/ignorados, 39s de testes/48,15s de comando, exit 0, migrations 001–016 somente no banco descartável da fixture. Inventário de leitura: 0 antes/depois, 0 novos remanescentes, 0 antigos removidos; nenhuma limpeza manual. Quatro casos novos, demais asserções financeiras preservadas. `git diff --check` aprovado.
- Resultados de 2026-10-02 abaixo são históricos. Migration 016 e arquitetura financeira preservadas; zero Efí/OAuth/Pix real e dados de produção. WhatsApp/e-mail não implementados. CI da correção será registrado no PR após publicação, sem antecipar aprovação.

| Correção | Teste |
| --- | --- |
| Vistoria sem indicação e referência correta | `VistoriaSemIndicacaoNotificaProprietariaNaCriacao` |
| Vínculo posterior e destinatários diferentes | `VinculoPosteriorNotificaIndicadoraSemDuplicarEventoDaProprietaria` |
| Rollback integral por falha de inserção da notificação | `FalhaNaNotificacaoDaIndicadaReverteLiquidacaoETodasNotificacoes` |
| Concorrência e reaplicação, uma notificação por destinatário | `AplicacoesConcorrentesNotificamCadaDestinatarioUmaVez` |
| Sucesso para ambas / falha sem sucesso | `JornadaPublicaRecebimentoConfirmadoEEnvioFalsoFinalizamIndicacaoAtomicamente`, `FalhaConfirmadaNaoPagaCashbackENotificaAdministracao` |
| Isolamento de usuários | `PortalENotificacoesSaoRestritosAoDestinatario` e testes HTTP do portal |
| Reload, resposta perdida, nova indicação e códigos isolados | `Jornada.test.tsx`, 13 cenários; substitui a expectativa antiga de reabrir formulário no reload |

Comandos desta correção: `dotnet build IndicaA2.slnx`; direcionados com filtro `Category!=MySqlIntegration&(FullyQualifiedName~Vistoria|FullyQualifiedName~Precificacao|FullyQualifiedName~Indicacao|FullyQualifiedName~Notificac|FullyQualifiedName~PagamentoPixAplicacaoResultado|FullyQualifiedName~Authorization|FullyQualifiedName~Autorizacao|FullyQualifiedName~Jornada|FullyQualifiedName~MySqlIntegrationPreflight)`; suíte rápida oficial (excluindo MySQL/Efí); frontend `npm run lint`, `npm test -- --run`, `npm run build` com TZ America/Sao_Paulo; `pwsh -NoProfile -File ./scripts/Invoke-MySqlIntegrationTests.ps1 -RequireMySql`; revisão completa do diff. Todos os comandos de validação após a autorização de acesso ao NuGet terminaram com exit 0.

## Jornada de indicação — implementação e validação local (2026-10-02)

Base aprovada: `574c5f20e227bb8d20138cef33a5ec66b616a637` (PR #37 integrado). Branch `feature/mvp-jornada-indicacao`. Os registros incrementais abaixo são históricos e superados pela validação final desta seção. Não representam autorização de produção.

- Conclusão de vistoria coordenada em transação única; envio externo continua exclusivamente nos motores financeiros existentes, fora da transação.
- Captação pública não cria conta. Chave aleatória de envio é armazenada somente como SHA-256, sem nome/telefone no hash; protocolo independente opaco. Consentimento explícito com versão e UTC; legado administrativo não recebe consentimento inventado.
- Notificações internas armazenam tipos/referências, sem mensagens arbitrárias ou PII. Canais externos não foram escolhidos. Portal recebe DTOs mascarados e escopo derivado da identidade autenticada.
- Migration 016 aditiva, sem seed e sem alterar 001–015. Cashback permanece 20%, sem teto novo; status CashbackPago acrescentado como 4, sem renumerar estados existentes.
- Decisão de concorrência: conclusão bloqueia vistoria/indicação antes de cashback; preparação e aplicação financeira usam indicação como prefixo comum antes dos respectivos locks financeiros. Atualização administrativa independente não sobrescreve indicação já concluída/paga. Nenhum HTTP ocorre nessas transações.
- Preparação sem Dados Pix mantém cashback disponível e cria notificações estruturadas; o worker usa os Dados Pix atuais somente no próximo tick normal. Valor arredondado a zero falha fechado, sem inventar mínimo comercial nem alterar os 20%.
- Portal deriva destinatário do `sub`; URLs/queries/payloads de troca de destinatário são rejeitados. Links dependem exclusivamente de `PublicWeb:BaseUrl` HTTPS validada. Rate limit da indicação: 10 solicitações/minuto por IP, independente do pagamento, antes dos stores; a implantação deverá configurar proxy confiável conforme sua topologia, sem confiar em headers enviados pelo público.
- Validação incremental (não final): build inicial 0 erros/6 warnings (4 preexistentes e 2 novos de nulabilidade, estes corrigidos); build seguinte 0 erros/1 warning preexistente; compilação incremental posterior 0 erros/0 warnings. Novos testes locais de validação pública/rate limit/worker: **31 aprovados**, 0 falhos/ignorados. Nenhuma execução MySQL desta entrega até este registro. `npm ci`: 258 pacotes, 0 vulnerabilidades reportadas; aviso de política de install scripts do esbuild, sem alteração do lockfile.
- Arranjos financeiros de Envio/reconciliação/aplicação passaram a utilizar vistoria concluída calculada, vínculo do usuário e indicação concluída. As verificações financeiras foram preservadas. Registros legados continuam legíveis nos repositories; não há backfill de produção.

### Contrato implementado

- `JornadaFinanceiraMySqlStore` scoped coordena `PATCH /api/vistorias/{id}/concluir`: bloqueia vistoria/indicação, exige pagamento confirmado coerente com snapshot, conclui, cria ou reutiliza Cashback (20%, AwayFromZero), aprova e prepara ordem criptografada se houver Dados Pix. Notificações e cadeia são confirmadas no mesmo commit; falhas/cancelamento revertem tudo. Sem indicação não há Cashback; indicação cancelada não gera benefício.
- Repetição de conclusão aplicada não refaz histórico. Cashback/ordem existentes só são reutilizados quando coerentes. Valor, beneficiário e material AES-GCM/AAD não são recalculados. Vistoria legada sem snapshot não gera benefício automático: exige regularização futura explícita, sem preço inventado. Ordens financeiras incoerentes falham fechadas antes da liquidação.
- Sem Dados Pix: Cashback Disponivel, sem ordem, com aviso interno à usuária e administração. O worker seleciona IDs de disponíveis sem ordem e com Dados Pix, usa primeiro tick, lote limitado e processamento sequencial. Falha de um item não impede os seguintes; falha do seletor espera próximo tick. Não resolve provider.
- Configuração `CashbackPagamentoPreparacaoWorker`: Habilitado=false, IntervaloSegundos=60, TamanhoLote=20; quando habilitado, intervalo 5–3600s e lote 1–100. Escopo por ciclo; nenhuma sobreposição. A criptografia é resolvida somente quando necessária, não ao consultar vistoria.
- Aplicação financeira existente estende a mesma transação: indicação antes dos locks financeiros, validação da jornada, Pix.Concluido + Cashback.Pago + Indicacao.CashbackPago + notificações. Falha confirmada preserva Cashback disponível e cria alerta. Não há nova política de retry; leases/reconciliação permanecem intactos.
- Atualizações administrativas obsoletas não regridem vistoria/indicação concluídas. Leitura administrativa concorrente vê a cadeia anterior ou a confirmada, nunca uma atualização parcial.
- Migration **016** adiciona origem/consentimento, hash/protocolo únicos, notificações com evento único/FK/escopo e índices. Migrations 001–015 intactas; sem seeds, backfill ou migrations no startup. Datas de eventos financeiros usam relógio MySQL; fronteiras HTTP usam TimeProvider.

### HTTP, interface e privacidade

| Fronteira | Rotas/contrato |
| --- | --- |
| Pública | `GET /api/public/indicacoes/codigos/{codigo}` somente utilizável; `POST /api/public/indicacoes` recebe consentimento e Idempotency-Key, devolve apenas protocolo opaco |
| Portal autenticado | `GET /api/minha-conta`, `/indicacoes`, `/cashbacks`, `GET/PUT /dados-pix`; identidade exclusivamente do usuário autenticado |
| Notificações próprias | `GET /api/notificacoes`, `/nao-lidas`, `PATCH /{id}/lida`, `/lidas`; ID de outro usuário retorna 404 |
| Administração | `GET /api/admin/jornada/indicadores`, `/origens`, `/notificacoes`, `/usuarios/{id}/link`; `PATCH /notificacoes/{id}/lida`, `/notificacoes/lidas`; política administrativa existente |
| Fechamento | `PATCH /api/vistorias/{id}/concluir` é a porta transacional, sem HTTP externo |

- Comandos HTTP manuais GerarCashback/AprovarCashback/CriarPagamentoPix/MarcarVistoriaConcluida retirados da superfície HTTP (`NonAction`) e da interface. Consultas preservadas; métodos internos legados não são portas HTTP. Transição administrativa explícita, testada por HTTP/OpenAPI.
- `/indicar/:codigo` não usa sessão nem cria conta: telefone normalizado, nome limitado, termo `2026-10-01` desmarcado por padrão. Hash contém somente chave aleatória, não PII; repetição recupera protocolo inclusive após desativação do link. Constraint decide concorrência, sem revelar conteúdo anterior.
- `/minha-conta` mostra primeiro nome da indicada, dois últimos dígitos do telefone, valores próprios e estado Pix sem IDs do provider. Dados Pix retornam máscara, nunca chave. Cache isolado por usuário/recurso e limpo na troca de sessão/logout; nenhuma PII em localStorage. Administração mantém menu, origem/consentimento, link, alertas e indicadores separados.
- Rate limit independente de cobrança (10/min/IP), 429/Retry-After quando disponível, no-store/no-referrer antes de store/provider. Links vêm de `PublicWeb:BaseUrl` HTTPS, não Host. Erros são genéricos; logs novos somente tipo/status, testados com marcador fictício.
- Notificações persistem tipos/referências: vínculo, pagamento confirmado, Dados Pix necessários, Cashback criado/pago, falha financeira, cobrança bloqueada/divergente. Evento único impede duplicação. Alertas administrativos compartilhados entre administradores; lista de 100 recentes e contagem integral de não lidas.
- Antes de produção: revisão jurídica do consentimento/LGPD e retenção, configuração HTTPS/proxy confiável, secrets externos, implantação administrativa do schema e habilitação operacional explícita. WhatsApp/e-mail/SMS/push externos não escolhidos. Sem deploy, dados reais ou preços comerciais.

### Matriz de cobertura

| Garantia | Métodos/classes |
| --- | --- |
| Jornada completa pública, recebimento, Pix falso e idempotência | `JornadaPublicaRecebimentoConfirmadoEEnvioFalsoFinalizamIndicacaoAtomicamente`, `ConclusaoCalculaVintePorCentoCriaOrdemCriptografadaENotificaUmaVez` |
| Falta de Dados Pix e preparação concorrente | `SemDadosPixConcluiENovoCadastroPermitePreparacaoIdempotente`, `PreparacoesConcorrentesNaoDuplicamOrdem` |
| Sem indicação, cancelada, pagamento ausente/divergente | `SemIndicacaoConcluiSemCashback`, `IndicacaoCanceladaNaoProduzCashback`, `PagamentoNaoConfirmadoFalhaSemMutacao`, `ValorDivergenteFalhaSemMutacao` |
| Rollback e cancelamento | `FalhaVistoriaReverteTudo`, `FalhaIndicacaoReverteTudo`, `FalhaCashbackReverteTudo`, `FalhaAprovacaoReverteTudo`, `FalhaOrdemReverteTudo`, `FalhaNotificacaoReverteTudo`, `CancelamentoAntesCommitReverteTudo`, `FalhaAoAtualizarIndicacaoPagaReverteCashbackPixENotificacoes` |
| Conclusão/leitura concorrentes e atualização antiga | `ConclusoesConcorrentesCriamUmaCadeia`, `LeituraAdministrativaDuranteConclusaoNaoVeCadeiaParcial`, `AtualizacoesObsoletasNaoRegridemVistoriaOuIndicacaoConcluidas` |
| Preservação de Cashback e ordem existentes | `CashbackPreexistenteCoerenteEReutilizadoSemAlterarSnapshot`, `OrdemPreexistenteCoerentePreservaMaterialCriptograficoETentativa` |
| Captação, privacidade, falha confirmada e schema | `CaptacaoConcorrenteRepeteProtocoloSemDuplicarOuCriarConta`, `PortalENotificacoesSaoRestritosAoDestinatario`, `FalhaConfirmadaNaoPagaCashbackENotificaAdministracao`, `Migration016PreservaFinanceiroEProtegeOrigemIndicesENotificacoes` |
| HTTP/autorização/rate limit/logs | `IndicacaoPublicaPipelineTests`, `PortalJornadaPipelineTests`, `JornadaValidacaoTests` |
| Worker, DI, enum | `CashbackPagamentoPreparacaoWorkerTests` (ticks Channel/TCS), `JornadaEhScopedEResolucaoNaoCarregaCriptografiaOuProvider`, `IndicacaoJornadaTests` |
| Interface | `Jornada.test.tsx` (11 cenários), `App.test.tsx`: consentimento, protocolo, duplicidade, 429, portal, máscaras, cache, notificações, ações manuais retiradas |

| Teste anterior alterado | Motivo | Cobertura preservada/substituta |
| --- | --- | --- |
| ConcluirAsync do VistoriaService | Atomicidade exige coordenador | Delegação ao store + conclusão/rollback MySQL |
| POST manual Cashback/Pix e OpenAPI | Comandos retirados da superfície HTTP | HTTP 405/POST ausente, GET e DTO seguro preservados, jornada completa |
| Aprovar Cashback no painel | Automação substitui ação manual | Ausência da ação, conclusão de vistoria e cancelamento explícito testados |
| Arranjos financeiros/dashboard | Jornada exige vistoria/indicação concluídas | Mesmas asserções monetárias; agrupamento espera Concluida/VistoriaConcluida |

### Resultados locais e histórico da validação

- Build completo e recompilações aprovados. Último `dotnet build IndicaA2.slnx --no-restore`: **0 erros/0 warnings**, 21,12s. Quatro warnings preexistentes de nulabilidade não foram corrigidos; build incremental não os reemitiu.
- Direcionados finais **370/370**, zero falhos/ignorados (74 Domain, 172 Application, 93 API, 31 Infrastructure), incluindo preflight **6/6**. Filtro: `Category!=MySqlIntegration&(FullyQualifiedName~Jornada|FullyQualifiedName~Indicacao|FullyQualifiedName~VistoriaServiceTests|FullyQualifiedName~Cashback|FullyQualifiedName~PagamentoPix|FullyQualifiedName~DependencyInjection|FullyQualifiedName~Authorization|FullyQualifiedName~MySqlIntegrationPreflightTests)`.
- Suíte rápida oficial **838/838**, zero falhos/ignorados (173 Domain, 227 Application, 275 API, 163 Infrastructure), exit 0; durações 192ms/1s/11s/5s. Comando: `dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests" --logger "console;verbosity=quiet"`.
- MySQL **251/251 em 20 classes**, zero falhos/ignorados, 1min03s de testes/70,33s do comando, exit 0. Script `pwsh -NoProfile -File ./scripts/Invoke-MySqlIntegrationTests.ps1 -RequireMySql`, conexão privada local sem Database, preflight e migrations **001–016** pela fixture descartável. Leitura antes/depois: **0 bancos antes, 0 depois, 0 novos remanescentes, 0 antigos removidos**; nenhuma limpeza manual. Os 25 novos cenários estão incluídos no total.
- Histórico MySQL superado: primeira execução 158/248 aprovados, 90 falhos (22s); helper compartilhado tentava persistir Agendada→Concluida sem persistir Realizada. Preparação corrigida, cenário afetado aprovado isoladamente. Segunda: 247/248 (37s); expectativa antiga do dashboard corrigida. Novos cenários + dashboard: **26/26**, 5s, antes da suíte final. Produção não foi enfraquecida.
- Histórico backend superado: 258 aprovados/3 falhos (rota 405, GET preservado no OpenAPI, formato estático do Trait); corrigidos e revalidados isoladamente (API 5/5, preflight 6/6). Frontend inicial 40/46, expectativas de ordenação das consultas independentes/ação removida corrigidas. Título antigo do login também ajustado e aprovado isoladamente. Exclusões por filtro não são aprovações.
- Frontend: `npm ci`, `npm run lint`, `npm test -- --run` e `npm run build` com TZ America/Sao_Paulo e runtime existente (npm 11). Resultado final **104/104**, zero falhos/ignorados, 5 arquivos, 28,47s, exit 0. Vite 4,61s, exit 0, dois avisos preexistentes Zod/Rollup. Nenhuma dependência/lockfile alterado. Uma execução anterior à última correção da expectativa do login teve 103/104; o teste afetado passou isoladamente antes desta execução completa.
- Zero Efí/OAuth/Pix real, somente providers falsos e dados fictícios. Workers permanecem desabilitados. CI backend/frontend/MySQL será acompanhado no PR após publicação; não é antecipado pelos resultados locais.

## PR #37 — ausência estruturada e cancelamento seguro (2026-09-30)

- A classificação anterior tratava ausência documentada em HTTP 400 como bloqueio permanente. GET/PATCH `/v2/cob/:txid` com `nome=cobranca_nao_encontrada` agora retorna ausência; GET `/v2/pix/:e2eId` com `nome=pix_nao_encontrado` mantém a inbox pendente. HTTP 404 continua aceito defensivamente. Referências: [cobranças imediatas](https://dev.efipay.com.br/docs/api-pix/cobrancas-imediatas/) e [gestão de Pix](https://dev.efipay.com.br/docs/api-pix/gestao-de-pix/).
- Apenas `nome` estruturado decide a classificação; mensagem/corpo não são propagados. Nome duplicado, JSON inválido, excesso de 64 KiB/profundidade 16 e códigos desconhecidos falham fechados. Timeout de leitura e renovação única após 401 preservados; rejeições conhecidas do PUT continuam distintas de ausência.
- Com remoção solicitada, Preparada/Indeterminada consulta o mesmo txid, nunca executa novo PUT. Ausência autenticada finaliza a mesma cobrança como Removida e cancela o pagamento na mesma transação. Ativa usa PATCH; ambiguidade continua consultável e confirmação impede cancelamento. Sem remoção solicitada, ausência permite PUT apenas em ciclo posterior, na mesma identidade.
- Seis integrações adicionadas: recuperação PUT/GET/PUT, inbox ausente seguida de confirmação única, cancelamento indeterminado idempotente, Preparada sem novo PUT, PATCH ausente e rollback integral do cancelamento. Inventário real validado: **226 casos em 19 classes**.
- Testes do adapter cobrem os códigos por operação, 404 defensivo, erro desconhecido, JSON inválido, nome duplicado, tamanho/profundidade e segredo fictício em mensagem, sempre sem repetição HTTP indevida. Nenhuma migration ou contrato financeiro alterado.

### Validação desta correção

- `dotnet build IndicaA2.slnx`: aprovado em 43,36s, 0 erros e 4 warnings preexistentes de nulabilidade em Usuario/UsuarioService.
- Direcionados: **165/165**, 0 falhos/ignorados (16 Domain, 31 Application, 79 Infrastructure, 39 API), incluindo os seis testes de preflight. Comando: `dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&(FullyQualifiedName~Cobranca|FullyQualifiedName~RecebimentoPix|FullyQualifiedName~PagamentoVistoriaServiceTests|FullyQualifiedName~MySqlIntegrationPreflightTests)" --logger "console;verbosity=minimal"`.
- Suíte rápida oficial: **791/791**, 0 falhos/ignorados (170 Domain, 208 Application, 162 Infrastructure, 251 API), exit 0; durações por projeto 338ms/920ms/5s/10s. Comando: `dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests" --logger "console;verbosity=quiet"`.
- Frontend: `npm run lint`, `npm test -- --run` e `npm run build` aprovados, TZ America/Sao_Paulo; **93/93 em 24,42s**, Vite 7,09s, preservados dois avisos de anotação Zod/Rollup. Executados pelo runtime Node existente com npm 11; nenhum arquivo de dependência alterado.
- MySQL: script oficial `pwsh -NoProfile -File ./scripts/Invoke-MySqlIntegrationTests.ps1 -RequireMySql`, uma execução, **226/226**, 0 falhos/ignorados, 26s de testes/32,9s do comando, exit 0. Conexão privada local sem Database; preflight único e migrations 001–015 no banco descartável. Inventário somente leitura: 0 bancos antes/depois, 0 novos remanescentes e 0 antigos removidos. Sem limpeza manual.
- Todos os comandos de validação concluíram com exit 0; `git diff --check` sem erros. Zero Efí/OAuth/Pix real ou dados de produção; HTTP do adapter exclusivamente simulado. CI do novo commit será registrado no PR após publicação, sem antecipar resultado.

| Garantia nova | Método |
| --- | --- |
| HTTP 400 por código e operação, sem mensagem sensível | `Http400DecideSomentePorNomeDocumentadoDaOperacao`, `PixNaoEncontradoHttp400PermaneceDisponivelParaConsultaPosterior` |
| Corpo inválido/excessivo/profundo/desconhecido falha fechado | `Http400InvalidoOuDesconhecidoNaoAutorizaAusenciaNemExpoeCorpo` (24 casos) |
| 404 defensivo GET/PATCH | `GetEPatch404ContinuamAceitosDefensivamente` substitui a expectativa restrita a GET, preservando ausência e chamada única |
| Recuperação HTTP real simulado, mesma identidade e ciclo posterior | `Http400AusenciaRecuperaCriacaoNoMesmoTxidSomenteNoCicloPosterior` |
| Inbox ausente seguida de confirmação idempotente | `Http400PixAusenteReagendaInboxEProximoCicloConfirmaUmaVez` |
| Cancelamento indeterminado sem novo PUT, atômico e idempotente | `CancelamentoDeCriacaoIndeterminadaConsultaAusenciaECancelaAtomicamenteSemNovoPut` |
| Preparada com remoção não cria cobrança | `CancelamentoDePreparadaImpedePutMesmoAposAusenciaAnterior` |
| PATCH ausente cancela a mesma cobrança | `PatchComAusenciaDocumentadaConcluiCancelamentoDaMesmaCobranca` |
| Falha de persistência reverte cancelamento/auditoria/lease | `CancelamentoPorAusenciaRevertePagamentoCobrancaAuditoriaELeaseSePersistenciaFalhar` |

Os resultados da seção seguinte pertencem ao HEAD anterior; não representam a validação desta ampliação.

## PR #37 — correções da revisão (2026-09-30)

- Cancelamento com recebimento desabilitado usa o serviço anterior sem resolver provider/protetor/certificado; o `NOT EXISTS` persistente continua impedindo cancelamento direto com histórico de cobrança. Habilitado continua coordenando remoção confirmada.
- Polling público: uma requisição por vez, timeout de 15s, intervalo mínimo de 10s e backoff de 10/20/40/60s para rede e 5xx. `Retry-After` delta ou data HTTP é limite inferior e pode superar o teto do backoff local. Aba oculta pausa consultas; desmontagem cancela. Dados anteriores permanecem durante indisponibilidade; 404 e estados terminais encerram polling, sem expor corpo/token.
- Classificação persistida somente por códigos técnicos controlados: GET cobrança 404 significa ausência; 409 exige GET posterior do mesmo txid; 429/5xx são transitórios; timeout/transporte/JSON/status desconhecido são indeterminados. 401 invalida somente o token rejeitado daquele escopo e permite uma única renovação na mesma invocação/identidade.
- A [documentação oficial de cobrança imediata](https://dev.efipay.com.br/docs/api-pix/cobrancas-imediatas/) documenta rejeições 400 de criação `valor_invalido`, `chave_invalida`, `documento_bloqueado`. Somente essas rejeições conhecidas do PUT tornam `FalhaDefinitiva` alcançável. 400 desconhecido e 422 não comprovam ausência: bloqueio operacional conservador, como 401 persistente/403, sem nova aquisição ou seleção automática. Nenhuma mensagem arbitrária do provider é armazenada.
- Falha definitiva finaliza auditoria/lease sem modificar pagamento e permite reemissão administrativa explícita com nova identidade, preservando histórico. Bloqueio operacional permanece auditável, sem reemissão automática; correção de credencial não libera silenciosamente o registro nem presume ausência financeira.
- Consulta e2e usa resultado tipado: confirmado, ainda não disponível, bloqueio operacional ou indeterminado. 404 mantém inbox aberta com consulta posterior em 30s, sem divergência imediata; bloqueio operacional interrompe seleção e aquisição, sem liquidar pagamento.
- Dashboard e endpoint de indicadores expõem `CobrancasDivergentes` e `EventosDivergentes` separadamente, sem soma ambígua de incidentes relacionados. Migration 015, mTLS, AES-GCM, leases, confirmação transacional, preços e Cashback permanecem preservados.
- Validação concluída nesta correção: build inicial aprovado com 4 warnings preexistentes de nulabilidade (`Usuario`/`UsuarioService`); recompilação final aprovada em 24,72s, 0 erros/0 warnings incrementais. Não foram corrigidos warnings fora do escopo.
- Direcionados sem MySQL: 198 casos (16 Domain, 31 Application, 68 Infrastructure e 83 API), 197 aprovados e uma falha de arranjo no novo teste OAuth por ausência de `CertificatePath` fictício. Corrigido somente o arranjo; teste isolado recompilado e aprovado (1/1). Os seis testes de preflight passaram na seleção. Toda essa cobertura voltou a passar na suíte rápida final.
- Suíte rápida final: **760 aprovados, 0 falhos, 0 ignorados** (170 Domain, 208 Application, 131 Infrastructure, 251 API), exit 0; durações por projeto 171ms/1s/4s/8s. Filtro exclui MySQL, sandbox Efí e diagnóstico TLS externo.
- Frontend: `npm ci`, lint e build aprovados; **93/93 testes**, zero falhas, 20,20s; Vite 4,27s. Preservados os dois avisos Zod/Rollup e o informativo esbuild/npm; zero vulnerabilidades no inventário npm (259 pacotes).
- MySQL oficial: **220/220 aprovados em 19 classes**, zero falhas/ignorados; 29s de testes e 37,1s do comando, exit 0. Variável de usuário carregada privadamente, destino local sem Database; script oficial com preflight e migrations 001–015 na fixture descartável. Inventário somente leitura: 0 bancos `indicaa2_test_*` antes, 0 depois, 0 novos remanescentes e 0 antigos removidos. Nenhuma limpeza manual. As seis integrações novas pertencem aos 220, não devem ser somadas novamente.
- Comandos: `dotnet build IndicaA2.slnx --no-restore`; seleção direcionada com `Category!=MySqlIntegration` e classes de cancelamento/cobrança/provider/recebimento/API/DI/preflight; teste isolado `UnauthorizedInvalidaSomenteEscopoRejeitadoRenovaUmaVezEMantemTxid`; suíte rápida oficial `Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests`; `npm ci`, `npm run lint`, `npm run test -- --run`, `npm run build` com TZ America/Sao_Paulo; `pwsh -NoProfile -File ./scripts/Invoke-MySqlIntegrationTests.ps1 -RequireMySql`. Nenhum teste externo Efí executado.
- `git diff --check` sem erros. Migration 015 e demais migrations sem alterações. Nenhuma chamada Efí/OAuth/Pix real ou dado de produção; apenas HTTP simulado e MySQL descartável. CI do novo commit será verificado após publicação e registrado no PR, sem antecipar aprovação.

| Correção | Cobertura identificável |
| --- | --- |
| Cancelamento desabilitado sem dependências operacionais | HTTP `CancelamentoDesabilitadoNaoResolveProviderOuSegredos`; MySQL `CancelamentoSemCobrancaPreservaFluxoLegadoECoordenadoIdempotentes` |
| Histórico em todos os estados bloqueia cancelamento legado | `CancelamentoLegadoNaoPodeContornarCobrancaPersistida`; HTTP `CancelamentoRejeitadoPermaneceErroDeDominioSemBypass` |
| Confirmado rejeitado e cobrança ativa aguarda remoção | `PagamentoConfirmadoRejeitaAmbosCancelamentosSemMutacao`, `CancelamentoEsperaRemocaoConfirmadaPeloProvider` |
| Falha definitiva, lease/auditoria, nova identidade explícita | `RejeicaoDefinitivaFinalizaAuditoriaSemPagamentoEPermiteReemissaoExplicita`; Domain `ReemissaoExigeTerminalComprovado` |
| Bloqueios permanentes não chamam a cada tick | `BloqueioOperacionalNaoChamaProviderACadaTickNemReemite`, `E2eAusenteReagendaSemDivergenciaEBloqueioOperacionalInterrompeTicks` |
| HTTP completo, JSON, timeout/transporte, cache 401 | `ErroHttpClassificadoSemConfirmacaoOuRepeticaoIlimitada`, `RejeicaoDocumentadaDeCriacaoEhDefinitivaSemRepeticao`, `ConsultaE2eDistingueAusenciaBloqueioEIndeterminacao`, `UnauthorizedInvalidaSomenteEscopoRejeitadoRenovaUmaVezEMantemTxid`, demais testes preservados de `EfiCobrancaPixVistoriaProviderTests` |
| Fontes de divergência independentes, vazio e sem provider | `IndicadoresSeparamFontesNoDashboardENoEndpointSemProvider`; `App.test.tsx` (quatro combinações) |
| Polling 429 delta/data/ausente, rede/503, timeout, limite, terminais, aba oculta e unmount | `Pagar.test.tsx`: fake timers e sinais; teste anterior que exigia parada após 500 substituído por backoff limitado com sanitização, mantendo as demais asserções |

## Recebimento Pix de vistoria — entrega vertical validada localmente (2026-09-29)

Registro histórico da entrega anterior (`bd19d1b`): resultados e regras abaixo foram posteriormente complementados pela correção de revisão acima, incluindo falha definitiva/reemissão, cancelamento desabilitado, polling e indicadores separados.

Esta seção supera as pendências e contagens intermediárias abaixo, preservadas como histórico. Base `cc9c6f79053fde6b3a73bd9988d424aef0c35405`; branch `feature/recebimento-pix-vistoria`. Publicação somente como draft, sem liberação para produção. CI será confirmado no PR, sem antecipar aprovação.

### Contrato e segurança

- Recebimento separado do envio de Cashback: `ICobrancaPixVistoriaProvider`, serviço administrativo, store transacional, inbox, processador e seletor próprios. Reutiliza somente handler mTLS e cache OAuth por escopo, agora seguro para acesso concorrente. Nenhuma mudança na fórmula de 20%, preços, snapshots, leases de envio ou migrations 001–014.
- Migration **015** cria `cobrancas_pix_vistoria`, `operacoes_cobranca_pix` e `recebimentos_pix_inbox`: FKs restritivas, DECIMAL(12,2), DATETIME(6), unicidades de txid/e2e/hash/link, checks e coluna gerada única por pagamento não terminal. Sem seed, trigger, procedure ou privilégio global. A fixture aplica 001–015 e remove apenas seu banco.
- Estados: Preparada, CriacaoEmProcessamento, Ativa, Indeterminada, ConfirmacaoPendente, Confirmada, Expirada, RemocaoPendente, Removida, FalhaDefinitiva e DivergenciaFinanceira. Respostas desconhecidas permanecem indeterminadas; não são convertidas arbitrariamente em falha financeira definitiva.
- Preparação bloqueia pagamento pendente, copia valor, cria txid GUID N, auditoria e lease em uma transação. Chamadas repetidas devolvem a cobrança existente. Provider sempre fora da transação; finalização exige token vigente e auditoria compatível. Lease: cinco minutos pelo relógio MySQL. Após crash/timeout, GET da mesma identidade vem antes de qualquer novo PUT; ausência comprovada permite PUT somente numa invocação posterior, nunca loop imediato.
- Remoção é solicitada e reconciliada. Resposta indeterminada não cancela pagamento. Reemissão explícita só após expiração/remoção comprovada e pagamento pendente; identidade antiga é conservada. A regra intermediária que mantinha ausência autenticada indefinidamente em conciliação foi superada: ausência comprovada após pedido de remoção cancela atomicamente cobrança/pagamento, conforme a correção acima. Recebimento tardio é divergência, nunca devolução automática; uma cobrança terminal já substituída não é reativada e a divergência é exposta no registro, na inbox/auditoria e nos indicadores.
- Webhook é sinal, não evidência financeira. Validação mTLS ocorre antes da leitura do corpo; limite 64 KiB/100 itens, campos mínimos e hash canonicalizado em microssegundos. HTTP 200 somente após commit; duplicata é idempotente. Não se persiste JSON ou dados do pagador. GET `/v2/pix/:e2eId` falso nos testes confirma identidade, valor e horário antes da transação cobrança/pagamento/inbox/auditoria. `PagoEm` vem da evidência autenticada. E2e já usado, txid desconhecido, valor divergente ou pagamento cancelado não confirmam.
- Ordem de locks financeiros: pagamento, depois inbox/cobrança relacionados, compatível com cancelamento/geração. Um claim de inbox isolado não mantém transação durante HTTP. Finalização após resposta/exceção/cancelamento usa `CancellationToken.None`; falha de persistência permanece explícita. Nenhum recebimento cria Cashback ou PagamentoPix automaticamente.
- Criptografia AES-256-GCM versionada usa chave independente `INDICA2_COBRANCA_PIX_ENCRYPTION_KEY`, nonce/tag e AAD `CobrancaPix:v1|id`. Material usa a primitiva existente com descarte seguro; Dados Pix não muda. Link aleatório de 256 bits, hash SHA-256, validade 24h, rotação invalida anterior. Texto puro do token somente na resposta de geração/rotação e memória transitória do navegador.
- `/pagar#TOKEN` remove fragmento imediatamente; `Authorization: PaymentLink`, sem query/path/storage/cache. Resposta pública contém apenas valor/status/vencimento/código utilizável/confirmação. Rate limit 30/min/IP retorna 429, corpo vazio, no-store/no-referrer e Retry-After quando informado. Teste comprova 30 consultas ao serviço e nenhuma adicional, zero chamada a store MySQL/provider, ausência de token/corpo nos logs e resposta sanitizada.
- QR gerado localmente com `qrcode.react` **4.2.0**, fixado no lockfile, sem CDN/serviço externo. Consulta periódica de estados não terminais a cada 10s, sem sobreposição, suspensa com aba oculta, interrompida nos terminais/desmontagem. Código só aparece quando ativo e utilizável.
- Painel: geração/cópia de link no pagamento, listagem com cliente/vistoria em JOIN único, estado/vencimento/confirmação/divergência, auditoria sob demanda, rotação confirmada e reemissão terminal. Dashboard agrega os indicadores sem provider. Nenhum token persistido é recuperado para exibição posterior.
- Worker separado e desabilitado por padrão; primeiro ciclo apenas após tick, lotes limitados, sequenciais, deduplicados e com backoff de 30s na seleção. Falha de seletor/item não encerra ciclos; cancelamento não vira erro e logs recebem somente tipo técnico, nunca exceção bruta.

### Endpoints e operação de homologação

| Método/rota | Proteção e efeito |
| --- | --- |
| GET `/api/cobrancas-pix-vistoria` e `/indicadores` | Administrador; somente leitura |
| POST `/api/cobrancas-pix-vistoria/por-pagamento/{id}` | Administrador; preparação idempotente e uma operação externa |
| GET `/api/cobrancas-pix-vistoria/{id}/auditoria` | Administrador; metadados seguros |
| POST `/api/cobrancas-pix-vistoria/{id}/link` | Administrador; cria/rotaciona hash; resposta no-store |
| PUT/GET `/api/cobrancas-pix-vistoria/webhook` | Administrador; URL/chave somente da configuração; nunca startup |
| GET `/api/public/cobranca-pix-vistoria` | PaymentLink + limite; sem ID e sem PII |
| POST `/api/webhooks/efi` e `/api/webhooks/efi/pix` | Certificado TLS confiável; probe e inbox durável |
| PATCH `/api/pagamentos-vistoria/{id}/cancelar` | Administrador; 202, coordenação de remoção, não confirmação imediata |

A rota manual `/confirmar` foi removida (404), assim como o método público de Application/Domain. A reidratação continua aceitando pagamentos históricos; evidência nova é vinculada pela auditoria à inbox. Idempotência após nova leitura é protegida no store por e2e/horário e estado persistido, não por propriedade transitória do objeto.

Configuração completa em `.env.example`, sem segredos preenchidos: flags de recebimento/worker false, prazo 3600s, tick 30s/lote 20, URLs HTTPS, CA externa, chave recebedora, AES independente e `EfiPix__*` sandbox/P12 externos. Desabilitado inicia sem esses segredos; habilitado valida opções, CA, chave privada e AES no startup. Somente host sandbox HTTPS raiz/443. O TLS cliente deve chegar diretamente ao Kestrel ou por passthrough; não há suporte a terminação com header encaminhado nesta entrega. Não confia em X-Client-Cert, não pula mTLS e não faz download externo de certificados durante validação. A CA oficial deve ser mantida externamente pela operação. Recebimento, worker e cadastro real do webhook exigem habilitação operacional posterior explícita.

### Validação final local

- `dotnet restore IndicaA2.slnx`: sucesso com acesso autorizado ao NuGet.Config local. Tentativa inicial no sandbox foi bloqueada antes da compilação; nenhum arquivo/configuração alterado para contornar.
- Build detectou uso indevido de Moq no projeto Infrastructure.Tests; substituído por provider falso próprio com contadores `Interlocked`, sem nova dependência. Build subsequente `dotnet build IndicaA2.slnx --no-restore`: **0 erros, 0 warnings**, 15,99s. A execução anterior mostrou o warning preexistente CS8604 em UsuarioService; não foi corrigido nesta feature.
- Direcionados: **258 aprovados, 0 falhos, 0 ignorados** (36 Domain, 80 Application, 61 Infrastructure, 81 API), incluindo seis preflight, segurança pública e regressão de envio/reconciliação/aplicação. Maior duração por projeto: 4s.
- Suíte rápida: **744 aprovados, 0 falhos, 0 ignorados** (169 Domain, 208 Application, 119 Infrastructure, 248 API); maior duração por projeto: 6s, exit 0. Efí sandbox/TLS e MySQL excluídos pelo filtro oficial.
- MySQL: **214/214 em 19 classes**, incluindo **29 novos casos** de recebimento; **0 falhos, 0 ignorados**, 25s de testes/32s do comando, exit 0. Execução oficial única `pwsh -NoProfile -File ./scripts/Invoke-MySqlIntegrationTests.ps1 -RequireMySql`; conexão local sem Database, preflight real único, migrations **001–015** no banco descartável. Cinco bancos antigos antes/depois, zero novos restantes e zero antigos removidos, confirmado por consulta somente leitura. Nenhuma exclusão manual.
- Frontend: `npm ci` (259 pacotes auditados, zero vulnerabilidades), lint aprovado, **77/77** testes em 21,18s, TypeScript/Vite build aprovado (4,24s de Vite), TZ America/Sao_Paulo. Dois avisos preexistentes de comentário PURE do Zod/Rollup e informativo de script esbuild no npm; não houve enfraquecimento do CI.
- Rate limit intermediário: 4/5; corrigido 503 para 429, caso isolado 1/1 e seleção seguinte 5/5. A suíte final inclui as asserções adicionais de logs, store/provider e Retry-After.
- `git diff --check` sem erros. Zero Efí/OAuth/Pix real, registro de webhook externo ou dados de produção. Build/testes reais acima não representam validação operacional do certificado ou das credenciais Efí.

Comando direcionado: `dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&(FullyQualifiedName~RecebimentoPix|FullyQualifiedName~CobrancaPix|FullyQualifiedName~CobrancaPublica|FullyQualifiedName~EfiCobranca|FullyQualifiedName~PagamentoVistoria|FullyQualifiedName~EfiPixProviderTests|FullyQualifiedName~PagamentoPixEnvio|FullyQualifiedName~PagamentoPixReconciliacao|FullyQualifiedName~PagamentoPixAplicacao|FullyQualifiedName~AdminWebPipelineTests|FullyQualifiedName~MySqlIntegrationPreflightTests)" --logger "console;verbosity=minimal"`. Suíte rápida usa o filtro oficial registrado no README. Frontend: `npm ci`, `npm run lint`, `npm run test -- --run`, `npm run build`.

### Matriz de cobertura

Os métodos MySQL abaixo pertencem a `CobrancaPixVistoriaMySqlIntegrationTests`; os casos são subconjuntos dos 214, não somar novamente.

| Requisito | Teste(s) |
| --- | --- |
| Migration, precisão, FKs, índices/unicidades, fixture e ausência de seed | `Migration015ProtegeUnicidadePrecisaoEFksRestritivasSemSeed`, `ConstraintsImpedemTxidELeaseIncompativeisSemMutacao`; bootstrap existente aplica 001–015 |
| Preparação, valor, auditoria/lease antes de HTTP, geração repetida | `PreparacaoPersisteIdentidadeAuditoriaELeaseAntesDoProvider` |
| Claim concorrente e uma cobrança aberta | `DuasPreparacoesConcorrentesPersistemUmaCobrancaEUmLease` |
| Rollback da preparação | `FalhaDePreparacaoReverteCobrancaAuditoriaEPagamento` |
| Lease expirado/reinício, GET da mesma identidade, token antigo | `RecuperacaoExpiradaConsultaMesmaIdentidadeERejeitaExecutorAntigo` |
| Timeout/indeterminado, GET antes de PUT posterior, sem loop | `TimeoutRecuperaPorGetEAusenciaPermitePutSomenteNaInvocacaoPosterior` |
| Código cifrado, hash/rotação/link anterior | `CodigoPublicoCriptografadoELinkRotacionadoInvalidaAnterior` |
| Adulteração e expiração do token | `CiphertextAdulteradoFalhaFechadoETokenExpiradoNaoDescriptografa`; `CobrancaPixProtectorTests` |
| Finalização/token incorreto/rollback durante expiração | `FalhaAoFinalizarReverteAuditoriaEConservaLease`, `TokenAdulteradoNaoFinalizaAuditoriaNemLiberaLease`, `ExpiracaoDuranteFinalizacaoReverteAuditoriaEAtualizacao` |
| Inbox durável/duplicidade, prova externa e confirmação idempotente | `InboxDuplicadaNaoConfirmaSemConsultaEConfirmacaoEhAtomicaIdempotente`, `PersistenciaInboxFalhaSemAceitarParcialmenteLote` |
| Atomicidade financeira e falha entre cobrança/pagamento | `FalhaEntreCobrancaEPagamentoReverteConfirmacaoEInbox` |
| Valor divergente/txid desconhecido/pagamento cancelado | `ValorDivergenteNuncaConfirmaPagamento`, `TxidDesconhecidoERecebimentoDePagamentoCanceladoGeramDivergencia` |
| E2e de outra cobrança não paga segundo pagamento | `EvidenciaVinculadaAOutraCobrancaNaoConfirmaSegundoPagamento` |
| Dois processadores, uma consulta/uma confirmação, zero Cashback/Pix | `DoisProcessadoresDisputamInboxComUmaConsultaEUmaConfirmacao` (sinais, liberação e await em finally) |
| Inbox expirada e executor antigo | `InboxExpiradaPermiteNovoExecutorSemAutorizarTokenAntigo` |
| Reemissão/histórico e concorrência | `ReemissaoSomenteDepoisDaExpiracaoComprovadaMantemHistorico`, `ReemissaoConcorrenteCriaUmaNovaIdentidadePreservandoAnterior` |
| Cancelamento/remoção/indeterminado/tardio | `CancelamentoEsperaRemocaoConfirmadaPeloProvider`, `CancelamentoIndeterminadoNaoCancelaEConfirmacaoTardiaAposRemocaoEhDivergencia`, `RecebimentoTardioDeCobrancaExpiradaNaoConfirmaNovaCobranca` |
| Proteção contra fluxo legado e pagamento inexistente/terminal | `CancelamentoLegadoNaoPodeContornarCobrancaPersistida`, `PagamentoInexistenteOuTerminalNaoCriaCobranca` |
| Backoff e consultas sem escrita | `ConsultaIndeterminadaNaoConfirmaELimitaProximaSelecao`, `LeituraPublicaAuditoriaESelecaoNaoAlteramDados` |
| Contratos provider, HTTP/scopes, erros, timeout/JSON/cancelamento | `EfiCobrancaPixVistoriaProviderTests`, regressão `EfiPixProviderTests`; `CacheOAuthIsolaEscoposDeEnvioERecebimento` |
| Configuração e lifetimes | `RecebimentoPixDependencyInjectionTests`, `DesabilitadoNaoExigeSegredos`, `HabilitadoSemSegredosFalha` |
| Certificado, header forjado, limites/validação e persistência antes de 200 | `RecebimentoPixWebhookTests` (23 casos, CA efêmera e store falso) |
| HTTP público, sanitização/limite/token/headers/nenhum SQL/provider | `CobrancaPublicaPipelineTests` (5); `CobrancaHabilitadaExigeAdministradorAntesDeResolverProvider` |
| Tick, sem sobreposição, falhas, cancelamento, deduplicação e logs | `RecebimentoPixWorkerTests` (7), composição MySQL em disputa/recuperação da inbox |
| Link/QR local/cópia/polling/fragmento/header/aba oculta | `Pagar.test.tsx` (8); estados terminais interrompem polling |
| Geração, rotação, histórico sob demanda, reemissão e cache limitado | `Cobrancas.test.tsx` (10), `App.test.tsx` (fluxo de pagamentos) |

### Testes adaptados por remoção da confirmação manual

| Teste anterior alterado/removido | Motivo | Preservação/substituto |
| --- | --- | --- |
| `ConfirmarAsync_QuandoPendente_DeveAtualizarPagamento` | Caso de uso manual removido por contrato | `ConfirmacaoManualNaoPertenceAoContratoPublico`, confirmação transacional MySQL e Domain `ConfirmacaoUsaHorarioProviderEEvidenciaIdempotente` |
| `ConfirmarAsync_QuandoJaConfirmado_NaoDevePersistirNovamente` | Não há mais comando público de confirmar | `LeituraDePagamentoConfirmadoNaoDevePersistirNovamente`, `InboxDuplicadaNaoConfirmaSemConsultaEConfirmacaoEhAtomicaIdempotente` |
| `PagamentoCriadoTemLocationETransicoes204` e duas combinações de autorização de `/confirmar` | Rota removida deve ser 404, não rota autorizável | `PagamentoCriadoTemLocationSemConfirmacaoManualECancelamentoCoordenado`, mantém Location e valida cancelamento 202 |
| Arranjos de pagamento confirmado em Domain/Application/MySQL | Método interno exige evidência/horário explícitos | Cenários/as­serções existentes conservados; fixtures passam evidência fictícia e horário, sem API manual |
| Ação frontend “Confirmar pagamento” | Substituída por cobrança | Teste de transição chama POST geração; página pública/worker/inbox cobrem confirmação verificável |

Limites: sem devolução, notificações, produção/deploy, autenticação pública de cliente ou proxy TLS por header. Listagens administrativas integrais como padrão do MVP. Não há chamada real para verificar credenciais nem cadastro real de webhook; isso exige operação posterior autorizada. Workers permanecem false em arquivos versionados.

## Recebimento Pix de vistoria — em implementação (2026-09-25)

Base aprovada: `cc9c6f79053fde6b3a73bd9988d424aef0c35405`. Recebimento será separado do envio de Cashback e permanecerá desabilitado por padrão. Webhook é sinal durável, não evidência financeira: confirmação exige consulta autenticada por endToEndId e comparação de identidade, valor e horário antes da transação financeira. Nenhuma chamada externa é autorizada nesta implementação.

Fontes oficiais consultadas: [cobranças imediatas](https://dev.efipay.com.br/docs/api-pix/cobrancas-imediatas/), [webhooks](https://dev.efipay.com.br/docs/api-pix/webhooks/), [gestão de Pix](https://dev.efipay.com.br/docs/api-pix/gestao-de-pix/) e [credenciais](https://dev.efipay.com.br/docs/api-pix/credenciais/). Contratos: PUT/GET/PATCH `/v2/cob/:txid`, GET `/v2/pix/:e2eId`, PUT/GET `/v2/webhook/:chave`. Não confundir a validação incremental abaixo com aprovação integral desta feature ou com os resultados históricos do PR #36.

### Decisões e validação incremental — entrega ainda incompleta

- Continuação de 2026-09-29: rate limit responde 429 sem corpo, `no-store`, `no-referrer` e propaga `Retry-After` quando disponível; teste captura logs e usa stores/provider estritos para provar ausência de acesso financeiro na rejeição. Novos cenários MySQL cobrem dois processadores concorrentes, retomada de inbox, GET antes de repetir PUT, reemissão concorrente, divergência tardia, ciphertext adulterado, evidência de outra cobrança e rollback por expiração dentro da transação. Inventário fonte: **214 casos em 19 classes**, ainda não executados nesta etapa.
- Listagem administrativa resolve cliente/vistoria em um único JOIN, sem N+1 e sem ampliar o contrato público. A geração na tela de pagamentos disponibiliza o link somente no estado transitório da janela. Auditoria e divergência tardia permanecem visíveis.
- CI mantém os três jobs. Corrigida a verificação preexistente do prefixo dos bancos: agora usa `CHAR_LENGTH('indicaa2_test_')`, pois o literal tem 13 caracteres, não 14. Não remove bancos antigos; o job apenas verifica seu servidor descartável.
- A configuração MySQL está presente nesta sessão (somente presença verificada). A execução real ocorrerá após revisão dos testes; resultados anteriores de ausência de configuração são históricos, não aprovação de integração.

- Em 2026-09-29, build incremental: 0 erros e 0 warnings. A primeira seleção dos cinco testes HTTP públicos produziu 4 aprovados e 1 falho: o middleware rejeitava excesso com HTTP 503 padrão. A configuração agora retorna explicitamente 429; o teste afetado foi recompilado e aprovado isoladamente (1/1, zero falhos/ignorados), comprovando também que a requisição excedente não consulta o serviço. Não houve teste MySQL ou chamada financeira externa.

- Identidade de evento canonicaliza horário em microssegundos antes do hash e da persistência, compatível com `DATETIME(6)`. A comparação financeira não deve divergir apenas por um tick que o banco não representa.
- Comandos relacionados a uma cobrança bloqueiam primeiro o pagamento, antes da cobrança e da inbox financeira. Provider permanece fora da transação. A cobertura transacional MySQL desta implementação ainda está pendente.
- Leitura HTTP com `ResponseHeadersRead` recebe também timeout próprio de 30 segundos para o corpo e limite de 64 KiB. Respostas incompletas, desconhecidas ou erros HTTP não autorizam confirmação nem retry imediato.
- Webhook distingue payload inválido de falha de persistência: erro do store não é convertido em HTTP 200 ou erro de validação. A resposta de sucesso exige commit da inbox.
- Build incremental `dotnet build IndicaA2.slnx --no-restore`: sucesso, 0 erros e 1 warning preexistente em `UsuarioService`, 1min00,67s. Alterações posteriores de coordenação e canonicalização ainda exigem novo build.
- Primeiro conjunto direcionado: **49 aprovados, 0 falhos e 0 ignorados** (15 Domain, 13 Application, 21 Infrastructure; maior duração por projeto 6,38s), exit 0. Filtro `FullyQualifiedName~RecebimentoPixTests|FullyQualifiedName~CobrancaPixVistoriaTests|FullyQualifiedName~CobrancaPixProtectorTests|FullyQualifiedName~EfiCobrancaPixVistoriaProviderTests`, com `--no-build --no-restore`. Provider usa exclusivamente handler HTTP falso. O teste de canonicalização adicionado após esse build não integra essa contagem.
- Ainda faltam cobertura completa HTTP/mTLS, worker, frontend, integrações MySQL e validação final. Nenhuma migration desta feature foi executada; nenhum commit ou publicação parcial foi feito; zero Efí/OAuth/Pix real.

### Continuação local — 2026-09-28 (não publicada)

- Preparação inicial passou a gravar cobrança, auditoria aberta e lease no mesmo commit. Uma geração repetida devolve a identidade existente sem chamar o provider novamente. Recuperação de lease expirado consulta primeiro o txid persistido.
- Confirmação usa o Domain com ID da evidência persistida e horário autenticado, dentro da transação da inbox/cobrança/pagamento. E2e vinculado a outra cobrança, valor/identidade/horário divergentes e recebimento tardio não autorizam confirmação. Cobrança terminal substituída não é reativada; divergência fica visível na inbox/auditoria e nos indicadores.
- Cancelamento administrativo desabilitado retorna conflito antes de resolver certificados/chaves. A atualização legada do repositório é bloqueada quando existe cobrança, impedindo contornar a coordenação com o provider.
- TLS do webhook deve chegar ao Kestrel diretamente ou por passthrough; nenhum header de certificado é confiado. A CA externa é verificada no startup habilitado. Não há relaxamento de validação TLS, registro automático de webhook ou chamada real.
- Página administrativa inclui navegação, geração explícita com link, rotação, reemissão terminal e histórico sob demanda. Dashboard mantém consulta própria somente leitura, sem resolver provider. Página pública usa QR SVG local e não persiste o token.
- Segundo conjunto direcionado: 14 Application e 15 API aprovados, sem falhos/ignorados. Os 13 Application da primeira execução estão contidos nos 14, não devem ser somados. Os 15 API cobrem mTLS, certificado não confiável/expirado, header forjado, limites e commit antes do HTTP 200. Worker: 7 aprovados em 7,99s, temporização por sinais, falha de seletor/item, cancelamento, lote e ausência de sobreposição.
- Suíte rápida intermediária: **710 aprovados, 0 falhos e 0 ignorados** (169 Domain, 208 Application, 110 Infrastructure, 223 API), exit 0. Antecede os últimos testes do worker/autorização e não é validação final.
- Frontend: primeira execução completa teve 66 aprovados e 1 falho (espera da montagem assíncrona do dashboard). Montagem sincronizada com `act`, sem aumento de timeout ou remoção de asserção; caso isolado aprovado (30 outros filtrados). Execução seguinte: **67/67 aprovados**, 33,18s, exit 0. Os oito casos públicos usam timers falsos. `lint` aprovado. Build inicialmente detectou quatro usos de data `null` incompatíveis com o tipo do formatador; contrato ajustado, build seguinte aprovado em 12,05s com dois avisos preexistentes Rollup/Zod. Mudanças posteriores ainda exigem revalidação final.
- Inventário estático atual: **203 integrações em 19 classes**, incluindo 18 novas de recebimento, ainda não executadas. Não há aprovação MySQL/migration 015 nesta etapa. A entrega integral, matriz final e publicação continuam pendentes.

## Revisão do PR #36 — pagamento e identidade do snapshot (2026-09-24)

- Correção localizada: criação de PagamentoVistoria recebe exclusivamente `VistoriaId`, rejeitando campos desconhecidos com HTTP 400. O valor é exatamente `Precificacao.ValorFinal` persistido, sem consultar preço ativo, recalcular ou aceitar valor do navegador. Pagamentos já persistidos e a fórmula de Cashback permanecem intactos.
- Vistoria sem snapshot falha fechada com `VistoriaLegadaSemPrecificacaoException`/409 e orientação de regularização administrativa futura, fora deste PR. Nenhuma criação automática de Cashback/Pix ou chamada de provider.
- Migration 014 ainda inédita em main corrigida: UNIQUE(id, tipo_planta_id, versao) e FK composta das três referências. Catálogo continua com FK própria; referências legadas totalmente nulas continuam permitidas. Sem migration 015, cascade ou trigger.
- Web remove valor editável e envia somente o ID. Mostra valor histórico para conferência, desabilita opções legadas e mantém confirmação/cancelamento e cache limitado. Erros da fronteira de pagamentos são sanitizados sem mensagem arbitrária ou objeto de exceção no logger.
- Cobertura adicional implementada para contrato, valor fracionário, legado, cancelamento, duplicidade real concorrente, identidade composta, conservação financeira e frontend. Resultados atuais abaixo; resultados do commit anterior nas seções seguintes são históricos.

### Validação da correção e matriz de cobertura

- `dotnet build`: sucesso, 0 erros e 4 warnings preexistentes em Usuario/UsuarioService, 1min33s. A primeira tentativa foi bloqueada pela leitura de NuGet.Config no sandbox antes de compilar; repetida com a permissão necessária, sem alteração de SDK, pacotes ou configuração.
- Direcionados: **392 aprovados**, 0 falhos/ignorados (85 Domain, 65 Application, 210 API, 32 Infrastructure, incluindo 6 preflight). Comando: `dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&(FullyQualifiedName~Precificacao|FullyQualifiedName~Vistoria|FullyQualifiedName~Cashback|FullyQualifiedName~API.Tests|FullyQualifiedName~DependencyInjection|FullyQualifiedName~MySqlIntegrationPreflightTests)" --logger "console;verbosity=minimal"`.
- Suíte rápida: **647 aprovados**, 0 falhos/ignorados (154 Domain, 194 Application, 210 API, 89 Infrastructure). Comando: `dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests" --logger "console;verbosity=quiet"`.
- MySQL oficial executado uma única vez após os direcionados: **185/185 aprovados em 18 classes**, 0 falhos/ignorados, 30 s de testes e 39,0 s do comando, exit 0. `pwsh -NoProfile -File ./scripts/Invoke-MySqlIntegrationTests.ps1 -RequireMySql`, conexão privada local sem Database; migrations 001–014 no banco descartável. Cinco bancos antigos antes e os mesmos cinco depois; zero novos restantes, zero antigos removidos e nenhuma remoção manual. Oito integrações adicionais nesta correção.
- Frontend: `npm run lint`, `npm test -- --run` e `npm run build` aprovados, **59/59 testes**, 37,45 s, TZ America/Sao_Paulo; TypeScript/Vite build em 15,82 s, dois avisos preexistentes Rollup/Zod. Nenhuma nova execução de npm ci nesta correção.
- Comandos de validação concluídos com exit 0, exceto a tentativa inicial de build bloqueada por permissão. `git diff --check` sem erros. Zero Efí/OAuth/Pix real, dados de produção ou alteração dos 20%. Recebimento Pix, webhook e regularização de legado permanecem fora do escopo. CI do novo commit será confirmado no PR, sem antecipar seu resultado.

Os testes abaixo são subconjuntos das suítes, não devem ser somados novamente. Nenhum teste anterior foi removido; os testes existentes de criação passaram a preparar vistoria calculada em vez de enviar valor manual.

| Garantia da revisão | Teste |
| --- | --- |
| Somente ID; campos financeiros rejeitados antes do serviço | Application `DtoPossuiSomenteVistoriaId`; API `PagamentoRejeitaQualquerCampoFinanceiro` (seis campos) |
| Valor histórico exato e duas casas; nenhuma escrita em outras tabelas | Application `CriarAsync_PreservaValorFinalFracionarioSemRecalcular`; API `PagamentoHttpDerivaValorDoSnapshot`; MySQL `PagamentoDerivaSnapshotComDuasCasasSemAlterarOutrasTabelas` |
| Nova versão, renomeação e desativação não mudam o pagamento | MySQL `PublicacaoRenomeacaoDesativacaoNaoAlteramValorHistoricoDoPagamento` |
| Legado sem referências permanece válido, mas não cria pagamento | Application `CriarAsync_LegadoFalhaFechadoSemEscrita`; API `PagamentoSemSnapshotRetornaErroControlado` (404/409); MySQL `LegadoComReferenciasNulasNaoCriaPagamentoNemRecalcula` |
| Cancelamento, propagação e falha sem retry/pagamento parcial | Application `CriarAsync_CanceladoNaoAcessaRepositorios`, `CriarAsync_FalhaPersistenciaNaoRepeteNemRetornaPagamento`, `CriarAsync_QuandoVistoriaExisteESemPagamento_DeveAdicionarERepassarCancellationToken`; MySQL `CancelamentoNaPersistenciaDeixaZeroPagamento` |
| Concorrência produz um pagamento, sem Cashback/Pix/auditoria | MySQL `DuasCriacoesConcorrentesPersistemUmPagamentoDoMesmoSnapshot`, barreira explícita e observação de ambas as tarefas em finally |
| FK aceita snapshot completo e rejeita tipo/versão incompatíveis | MySQL `PagamentoDerivaSnapshotComDuasCasasSemAlterarOutrasTabelas`, `FkCompostaRejeitaPrecoDeOutroTipoSemMutacao`, `FkCompostaRejeitaVersaoIncompativelSemMutacao` |
| Ordem das três colunas, índice único e regras restritivas | MySQL `SchemaConfirmaIdentidadeCompostaRestritivaEIndiceUnico` |
| Resposta/log sem payload arbitrário | API `PrecificacaoSanitizacaoTests.ExcecaoArbitrariaNaoVazaEmRespostaOuLogger`, agora também na rota de pagamentos |
| Formulário sem valor editável, legado bloqueado, payload somente ID | Web `pagamento não possui campo de valor e legado fica indisponível`, `pagamento mostra conferência histórica e envia somente vistoriaId` |
| Erros seguros, cache limitado e teclado | Web `pagamento traduz erro %s sem exibir payload arbitrário`, `pagamento invalida somente pagamentos e dashboard`, `seletor de pagamento e botão são acessíveis por teclado` |


## Precificação versionada e catálogo de plantas (2026-09-23)

Contrato desta entrega: requisitos aprovados pelo proprietário na conversa de implementação. A especificação `IndicA2-especificacao-tecnica.md` é um documento externo; o caminho histórico `sources/IndicA2-especificacao-tecnica.md` não existe no repositório. Os documentos Word históricos são preservados, sem conversão. As decisões desta seção substituem a referência a uma cópia local e a antiga decisão de texto livre para novas vistorias.

- Catálogo administrável, sem enum comercial ou seeds: nome com Trim, unicidade sem diferença de caixa, ID estável e desativação sem exclusão. Nenhum tipo ou preço comercial será inserido. A A2 deve fornecer os valores comerciais; os exemplos da especificação não são oficiais.
- Novas vistorias exigem tipo ativo por ID e preço ativo; textos legados continuam intactos, sem correspondência por nome, backfill, recálculo ou conversão automática.
- Versionamento e criação calculada coordenados pelo lock da linha do catálogo, seguido do preço. Versões crescentes por tipo; a unicidade da versão ativa é protegida no MySQL. Renomeação conserva nomes históricos das versões e vistorias.
- Dashboard: tipos cadastrados = ativos; com preço = ativos com versão ativa; sem configuração = ativos sem versão ativa. Inativos e textos legados não entram; catálogo vazio retorna zero.
- Motor decimal puro: base = preço/m² × área; Total adiciona fixo ou percentual da base, Simples não adiciona. Somente o valor monetário final é arredondado em duas casas, AwayFromZero. Limites técnicos e precisão são validados antes de persistir, sem arredondamento silencioso dos parâmetros.
- Decisões consolidadas: migration 014 sem seeds, catálogo com nome normalizado por Trim/ToUpperInvariant e UNIQUE binária; preço com UNIQUE(tipo, versão) e coluna gerada `tipo_ativo` UNIQUE. Publicação, renomeação, desativação e criação bloqueiam primeiro o catálogo; nova vistoria grava base e snapshot na mesma transação ReadCommitted. Os pontos internos de falha são no-op em produção, sem triggers. Nenhuma transação toca em Pix ou Cashback.
- Limites técnicos, não comerciais: nome até 150 caracteres; área DECIMAL(10,2); preço/acréscimo DECIMAL(12,4); percentual máximo 10000%; base DECIMAL(24,6); final DECIMAL(12,2). Entradas fora da precisão são rejeitadas, nunca arredondadas silenciosamente. O snapshot usa nome atual do catálogo; cada versão conserva o nome que tinha ao ser publicada.
- Validação intermediária: build com 0 erros e 4 warnings preexistentes; frontend lint/build aprovados, 50 testes aprovados. Uma seleção direcionada sem parênteses incluiu indevidamente testes MySQL; falharam no TLS local antes dos cenários, sem validação do schema. O preflight daquele binário anterior ainda esperava 174 casos; recompilado com inventário 177. Seleção corrigida, excluindo MySQL: 101 aprovados (22 Domain, 30 Application, 43 API, 6 preflight), 0 falhos/ignorados. Cobertura da API continua sendo ampliada; estes não são resultados finais.
- Não houve publicação parcial, chamada Efí/OAuth/Pix real, alteração de Cashback, leases ou auditorias Pix.

### Contratos e persistência

`TipoPlanta`, `PrecoVistoria` e `MotorPrecificacaoVistoria` pertencem ao Domain; `IPrecificacaoService` e `IPrecificacaoStore` são portas da Application, com mapeamento manual. Serviço/store são Scoped e recebem o relógio `TimeProvider`. O motor recebe o instante explicitamente, sem I/O, horário global, HTTP ou banco. SQL parametrizado; strings interpoladas contêm apenas listas constantes de colunas, nunca entradas. Nenhuma dependência financeira nova, EF Core, AutoMapper ou barramento.

Publicação recebe `versaoEsperada`: 0 na primeira, última versão histórica nas seguintes, inclusive após desativação. Lock do catálogo serializa publicação/criação/renomeação/desativação; leitura MAX sob esse lock produz a próxima versão. Conflito retorna 409. A transação desativa a anterior e insere a nova, ou reverte tudo. UNIQUE(tipo, versão) e UNIQUE da coluna gerada `tipo_ativo` são garantias persistentes adicionais. Não há edição financeira de versão histórica nem endpoint DELETE. Desativação de tipo com preço ativo retorna conflito e exige ação explícita no preço.

Vistoria usa o nome atual do catálogo, preço/m², modalidade, acréscimo aplicado (zero no Simples), base, final, tipo/versão/IDs e instante UTC. A coluna existente `tipo_planta` passa a ser snapshot do nome nas novas linhas e continua texto original nas antigas; área e pacote existentes também pertencem ao snapshot. Nove colunas novas são todas nulas no legado ou completas na criação calculada, protegidas por CHECK e FKs restritivas. Não há backfill, recálculo, exclusão ou conversão de textos. `VistoriaMySqlRepository` lê o snapshot sem recalcular e atualiza somente status/timestamp; sua inserção legada rejeita entidade calculada para não perder o snapshot.

### API e painel

Todos os endpoints novos exigem Administrador (401 anônimo, 403 usuário comum). Respostas são DTOs; falhas de domínio 422, configuração/conflito 409, tipo inexistente 404, campos desconhecidos 400. Logs desta fronteira registram somente tipo técnico/status, sem objeto de exceção ou mensagem arbitrária.

| Operação | Endpoint |
| --- | --- |
| Listar/cadastrar catálogo | GET/POST `/api/tipos-planta` |
| Renomear/desativar | PUT `/api/tipos-planta/{id}`; PATCH `/{id}/desativar` |
| Preços ativos | GET `/api/precos-vistoria` |
| Histórico decrescente | GET `/api/precos-vistoria/por-tipo/{id}/historico` |
| Primeira/nova versão | POST `/api/precos-vistoria/por-tipo/{id}` |
| Desativar versão ativa | PATCH `/api/precos-vistoria/por-tipo/{tipoId}/{precoId}/desativar` |
| Simulação sem persistência | POST `/api/precos-vistoria/simular` |
| Snapshot/legado | GET `/api/vistorias/{id}/precificacao` |

Breaking change administrativo explícito: POST `/api/vistorias` exige `tipoPlantaId`; não aceita `tipoPlanta`, `valor` ou `valorFinal`. `usuarioId`, `areaM2`, `pacote` e `dataAgendada` permanecem. Resposta informa `legado`, `tipoPlantaId` opcional e `precificacao` opcional; registros antigos continuam legíveis. A simulação recebe somente tipo, área e pacote e retorna `simulacao=true`; na criação o servidor recarrega a versão e responde `simulacao=false`, sem confiar na prévia.

Web adiciona `/tipos-planta` e `/precos-vistoria`, histórico somente leitura, conflitos controlados e seletor ativo na criação. RHF/Zod validam formato; decimais de entrada seguem como strings para leitura decimal no backend. JavaScript somente formata a resposta, não calcula tarifa. Exibição preserva até quatro casas dos parâmetros/seis da base, final BRL com duas. DataAgendada conserva o horário civil sem conversão de fuso. Queries de histórico são abertas sob demanda; alteração de área consulta somente simulação. Invalidação é limitada aos recursos envolvidos, histórico/simulação do tipo e dashboard; falhas não bloqueiam módulos independentes.

### Matriz de cobertura

Casos são subconjuntos das suítes abaixo, não somar duas vezes. Prefixos identificam as classes; nomes abreviados nesta matriz referem-se aos métodos exatos nessas classes.

| Requisito | Evidência automatizada |
| --- | --- |
| Fórmulas Simples/fixo/percentual | Domain `PrecificacaoTests.Formula`; MySQL `TotalFixoGravaValorCalculado`, `TotalPercentualArredondaSomenteFinal`, `SimplesGravaSnapshotCompleto` |
| Frações/quatro casas/meio centavo/determinismo/limites | `FracionariosEPreservacaoQuatroCasas`, `MeioCentavoAwayFromZero`, `DeterminismoSemMutacao`, `AreaInvalida`, `PrecoInvalido`, `AcrescimoNegativo`, `PercentualForaDoLimite`, `OverflowECapacidadeColuna` |
| Catálogo, Trim, caixa, tamanho, rename, inativo | Domain `CriarRenomearDesativarTipoPreservaId`, `NomeVazio`, `NomeLongo`; MySQL `CriarTipoNormalizaNomeERejeitaDuplicidadeDeCaixa`, `ConcorrenciaNomesEquivalentesTemUmaCriacao`, `TipoInativoNaoRecebePrecoNemVistoria`, `TipoComPrecoAtivoNaoPodeSerDesativado` |
| Versionamento/ativação/histórico/concorrência | MySQL `PrimeiraVersaoAtivaEPersistenciaDecimal`, `PublicacaoPreservaHistoricoInativaAnteriorEOrdena`, `PublicacoesConcorrentesConflitamSemDuasAtivas`, `DesativacaoNaoReutilizaNumeroHistorico`, `ConstraintRejeitaDuasVersoesAtivasMesmoForaDoStore` |
| Sem seeds/preço ativo ausente | MySQL `CatalogoVazioNaoGeraSeedsOuPrecos`, `SemPrecoFalhaFechadoSemVistoria`; Application `PrecoAusentePropagaSemCriarVistoria` |
| Snapshot/legado/rename/atualização não financeira | MySQL `LegadoPermaneceSemCatalogoSemConversao`, `RenomeacaoENovoPrecoNaoAlteramSnapshot`, `AtualizacaoNaoFinanceiraPreservaSnapshot`; Application `DtoLegadoESnapshotSaoExplicitos` |
| Rollback/cancelamento/FK/concorrência de criação | MySQL `FalhaAposVistoriaReverteTudo`, `FalhaAposSnapshotReverteTudo`, `FalhaPublicacaoReverteDesativacaoAnterior`, `FalhaFkNaVistoriaNaoAlteraPreco`, `CancelamentoNaoEscreve`, `CancelamentoAposInsertReverteVistoriaESnapshot`, `PublicacaoConcorrenteComVistoriaNaoMisturaVersoes` |
| Leitura/simulação não altera finanças/auditorias | MySQL `SimulacaoESelecaoPreservamFinancasEAuditorias`; Application `SimulacaoNaoEscreveEUsaRelogio`; API `SimulacaoRetornaDtoSemEscritaOuSegredos` |
| Schema/decimais/nullable/FKs/índices/sem alteração Pix | MySQL `Migration014ColunasDecimaisNullableEUnicidade`, `SchemaFinanceiroNaoRecebeColunasDePreco`; bootstrap aplica 014 depois de 013 |
| Dashboard ativo/inativo/vazio/sem preço | MySQL `DashboardContaSomenteAtivosComOuSemPreco`; Web `dashboard sem preços retorna zero sem consultar módulos independentes` |
| Token/DI/cancelamento | Application `CriacaoNormalizaEPropagaToken`, `RenomeacaoDesativacaoHistoricoPropagamToken`, `CancelamentoNaoAcessaStore`; API `DiResolveServicosScoped`, `CancelamentoDoControllerPropagaSemRepetir` |
| HTTP/admin/erros/sem exclusão/sem valor cliente | API `AutorizacaoObrigatoria`, `ConflitosRetornamProblemDetailsSeguro`, `CriacaoVistoriaRejeitaTextoLivreEValorManual`, `NomeInvalidoNaoPersiste`, `PublicacaoInvalidaNaoAcessaStore`, `SimulacaoInvalidaNaoAcessaStore`, `SemExclusaoFisica` |
| Criação HTTP e snapshot oficial | API `CriacaoHttpRetornaSnapshotCalculadoELocation`, `AdministradorPublicaEDesativaSemEditarVersaoHistorica`; Application `NovaVistoriaSemCatalogoNaoAcessaDependencias` |
| Sanitização | API `PrecificacaoSanitizacaoTests.ExcecaoArbitrariaNaoVazaEmRespostaOuLogger`, marcador secreto fictício |
| Web/catalogar/publicar/desativar/histórico/Zod | `Precificacao.test.tsx`: `cadastra tipo com nome normalizado`, `renomeia sem exclusão física`, `conflito ao desativar orienta remover preço ativo`, `publica nova versão com modalidade %s`, `mostra lista ativa e histórico imutável`, `valida Zod sem cálculo financeiro` |
| Web/preview/BRL/horário/cache/independência/acessibilidade | `simula usando backend e exibe BRL`, `vistoria envia ID área pacote sem valores calculados e preserva horário`, `mudança de área refaz somente simulação`, `cache de módulos independentes não é invalidado`, `falha do histórico não bloqueia catálogo ou simulação`, `preserva quatro casas do preço na exibição`, `campos do catálogo são acessíveis por teclado e label` |

### Resultados locais desta entrega

- Build `dotnet build IndicaA2.slnx --no-restore`: sucesso. Build completo 0 erros/4 warnings preexistentes em Usuario/UsuarioService (19,85 s); último incremental 0 erros/0 warnings (10,61 s). O warning xUnit2031 introduzido no teste foi corrigido antes da validação final.
- Direcionados: **131 aprovados**, 0 falhos/ignorados (22 Domain, 30 Application, 60 API, 19 Infrastructure incluindo os **6 preflight**).
- Suíte rápida oficial: **632 aprovados**, 0 falhos/ignorados (154 Domain + 189 Application + 200 API + 89 Infrastructure). Durações por projeto: 359 ms, 1 s, 10 s, 5 s. Filtro excluiu todas as integrações MySQL e ambas as classes externas Efí.
- MySQL oficial: variável privada disponível, conexão local sem Database. **177/177 aprovados em 17 classes**, 0 falhos/ignorados, testes 26 s, comando 35,0 s, exit 0. Inclui 28 novas integrações de precificação e migrations 001–014 no banco descartável. Cinco bancos antigos antes e os mesmos cinco depois, nenhum novo restante, nenhuma remoção manual. Falha TLS anterior foi restrição do processo sandbox; a execução autorizada fora dessa restrição usou a mesma conexão, sem mudar SSL, senha ou permissões.
- Frontend: npm ci aprovado; lint final sem erros/warnings; **53/53 testes aprovados**, 0 falhos/ignorados, 15,87 s; TypeScript/Vite aprovados (Vite 5,51 s). Execução intermediária **50/50** (20,90 s) precedeu três cenários adicionais e a preservação visual de quatro casas. Dois avisos preexistentes Rollup/Zod sobre anotações PURE e aviso informativo npm11 de postinstall do esbuild; zero vulnerabilidades reportadas por npm ci. Fuso America/Sao_Paulo. A primeira tentativa de lint foi impedida pela leitura do runtime Node no sandbox (EPERM); executada com autorização fora dessa restrição, sem alteração de dependências ou lockfile.
- Workflow preserva backend/frontend/MySQL, sem enfraquecer filtros, sem continue-on-error e com checagem de bancos restantes. CI do novo PR ainda não executado; consultar no HEAD publicado, sem antecipar aprovação.

Comandos: build acima; direcionados com filtro `Category!=MySqlIntegration&(FullyQualifiedName~Precificacao|FullyQualifiedName~VistoriaServiceTests|FullyQualifiedName~VistoriasControllerTests|FullyQualifiedName~MySqlIntegrationPreflightTests|FullyQualifiedName~Dashboard|FullyQualifiedName~DependencyInjection)`; suíte rápida com filtro oficial `Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests`; `pwsh -NoProfile -File ./scripts/Invoke-MySqlIntegrationTests.ps1 -RequireMySql`; frontend `npm ci`, `npm run lint`, `npm test -- --run`, `npm run build` (npm11 via runtime local); `git diff --check` e revisão do diff.

Limites: nenhum preço comercial ou tipo pré-cadastrado; A2 deve informar seus valores. Recálculo de registros existentes, recebimento Pix, webhook, notificações, alteração dos 20%, retry, deploy e produção não fazem parte desta entrega. Documentos binários/históricos, regras financeiras e migrations anteriores foram preservados. Não houve Efí/OAuth/Pix real ou dado financeiro de produção.

## PR #35 — correções da revisão (2026-09-22)

- A falha inicial do CI MySQL aconteceu antes dos testes, na autenticação `caching_sha2_password`. `AllowPublicKeyRetrieval=True` fica restrito à conexão do container efêmero em 127.0.0.1, compartilhada com a verificação de descarte. Nenhum servidor, grant ou conexão real foi alterado.
- `DataAgendada` conserva o horário civil sem fuso: `datetime-local` envia o texto original, sem `toISOString`. `businessDate` formata sem criar um instante; `utcDate` continua tratando CreatedAt, UpdatedAt, PagoEm e CalculadoEmUtc como instantes. Os testes frontend e o job CI usam America/Sao_Paulo para comprovar 14:30 sem deslocamento.
- A listagem global usa `IPagamentoPixLeituraAdministrativaStore` / `PagamentoPixLeituraAdministrativaMySqlStore`, scoped. SELECT explícito de nove campos seguros, ordem created_at DESC, id DESC, mapeamento direto ao DTO e timestamps UTC. Não seleciona ciphertext, nonce, tag, versão, leases ou provider; não materializa entidade nem chama Desproteger. O serviço delega somente essa listagem à porta; consultas unitárias conservam o repository completo. A extensão de listagem integral adicionada ao repository no MVP foi removida.
- Páginas carregam apenas o próprio recurso e suas dependências: usuários nenhuma; indicações usuários/vistorias; vistorias usuários; pagamentos vistorias/usuários; Cashback pagamentos/usuários; Pix Cashback/usuários. Formulários verificam somente seus sources. Invalidação limitada ao recurso afetado e dashboard; Dados Pix invalida somente o usuário editado.
- O card TotalUsuarios passa a **Usuários cadastrados**, pois inclui administradores, não somente clientes.
- Cobertura ampliada sem remover integrações: inventário **149 casos em 16 classes**. Novos casos MySQL cobrem ciphertext inválido sem descriptografia, ausência de mutação e manutenção da descriptografia nas consultas completas; o teste de ordenação confere todos os nove campos. DI não resolve protetor para a leitura. Testes frontend cobrem horário civil, falhas independentes, seletores e ausência de requisições desnecessárias.
- Validação local desta correção: build completo aprovado, 0 erros e 4 warnings preexistentes (81,43 s). Build incremental após fortalecer as asserções: 0 erros e 3 warnings preexistentes de Usuario (23,85 s). Nenhum warning novo introduzido.
- Direcionados: **138 aprovados**, 0 falhos/ignorados (37 Domain, 39 Application, 43 API e 19 Infrastructure, incluindo os **6 preflight**). Suíte rápida: **553 aprovados**, 0 falhos/ignorados (132 + 181 + 151 + 89).
- MySQL oficial: **149/149 aprovados**, 0 falhos/ignorados, 23 s, exit code 0, em banco descartável com migrations existentes. Verificação de metadados: cinco bancos antigos antes e os mesmos cinco depois; **nenhum novo banco temporário restante**, sem remoção manual. A primeira tentativa de invocar o script não iniciou testes por caminho padrão inexistente do PowerShell; após localizar o executável do runtime 7.6.5, a suíte executou uma vez com sucesso. Nenhuma conexão/configuração do servidor foi alterada.
- Frontend: npm ci aprovado, zero vulnerabilidades reportadas; lint sem erros/warnings; **30/30 testes aprovados** em America/Sao_Paulo (43,39 s); TypeScript/build Vite aprovados (Vite 6,27 s), com os dois avisos preexistentes de comentários PURE do Zod. npm 11 também informou o postinstall de esbuild fora da lista allowScripts; instalação concluída, sem alteração do lockfile.
- Resultados do MVP abaixo são históricos. Os três jobs GitHub serão verificados no HEAD publicado e registrados no corpo do PR; os resultados locais não antecipam aprovação do CI. Zero Efí/OAuth/Pix real, dados de produção ou mudança de migrations/worker/finanças.

Comandos desta revisão (testes direcionados são subconjunto, não somar novamente):

```powershell
dotnet build IndicaA2.slnx
dotnet build IndicaA2.slnx --no-restore
dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&(FullyQualifiedName~AdminWebPipelineTests|FullyQualifiedName~AdminReadServiceTests|FullyQualifiedName~PagamentoPixServiceTests|FullyQualifiedName~DependencyInjection|FullyQualifiedName~VistoriaTests|FullyQualifiedName~VistoriaServiceTests|FullyQualifiedName~MySqlIntegrationPreflightTests)" --logger "console;verbosity=minimal"
dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests" --logger "console;verbosity=quiet"
pwsh -NoProfile -File ./scripts/Invoke-MySqlIntegrationTests.ps1 -RequireMySql
# src/Web: npm 11 pelo runtime disponibilizado; TZ=America/Sao_Paulo
npm ci
npm run lint
npm run test -- --run
npm run build
git diff --check
```


## Painel administrativo web MVP (2026-09-21)

Base: `5594ea8`, branch `feature/admin-web-mvp`. Entrega vertical com API administrativa, leitura agregada MySQL e aplicação React em `src/Web`; o projeto Node não participa da solução .NET.

### Portas HTTP e segurança

Todas as rotas novas exigem a policy `Administrador` (401 sem autenticação, 403 para usuário comum):

| Recurso | Rotas |
|---|---|
| Usuários | POST/GET `/api/usuarios`; GET/PUT `/api/usuarios/{id}` |
| Dados Pix | GET/PUT/DELETE `/api/usuarios/{usuarioId}/dados-pix` |
| Pagamentos de vistoria | POST/GET `/api/pagamentos-vistoria`; GET por ID e `por-vistoria/{vistoriaId}`; PATCH `{id}/confirmar` e `{id}/cancelar` |
| Pagamentos Pix | GET `/api/pagamentos-pix` |
| Dashboard | GET `/api/admin/dashboard` |

Controllers delegam aos serviços existentes, registrados scoped. Usuário criado continua comum; não há campos de role/senha na edição. PUT exige igualdade entre ID da rota e corpo. Duplicidades, unicidade de pagamento por vistoria e transições permanecem no Domain/Application. A confirmação de pagamento não gera Cashback nem recebe Pix. `ActionName` no GET de Vistorias assegura a resolução de `CreatedAtAction`, sem mudar regras de vistoria.

`DadosPixSeguroResponse` expõe ID, usuário, tipo, máscara e timestamps: CPF/CNPJ/telefone revelam no máximo quatro caracteres finais; e-mail oculta toda parte local; aleatória fica inteiramente mascarada. GET de usuário existente sem chave retorna **204**; inexistente, **404**. PUT também retorna somente máscara. A verificação do usuário usa `ObterPorIdAsync` com o mesmo CancellationToken, sem ampliar contratos de repositório.

Falhas de Dados Pix recebem mensagem controlada e log somente de tipo/status. O log bruto de exceção do middleware ASP.NET é suprimido para que não anteceda o handler sanitizado; o handler mantém os logs dos demais fluxos. Teste HTTP captura também os logs e comprova que uma exceção contendo chave fictícia não a expõe. Nenhum corpo de requisição é registrado. Criptografia/schema de Dados Pix e PagamentoPix permanecem intactos.

A listagem global Pix usa a porta administrativa de leitura descrita na correção de 22/09, ordenação `created_at DESC, id DESC` e projeção manual para `PagamentoPixResponseDto`, sem chave, material criptográfico, lease ou provider desde o SELECT. Nenhum novo endpoint de processamento.

### Dashboard somente leitura

`IAdminDashboardStore` pertence à Application; `AdminDashboardMySqlStore` à Infrastructure. A API não contém SQL. Uma transação **somente leitura, RepeatableRead**, mantém os agregados no mesmo snapshot; não usa locks de escrita ou leases. Agrupa todos os status e inicializa ausências com zero. Somas MySQL DECIMAL são lidas como decimal, sem double, joins multiplicadores ou descriptografia. `UTC_TIMESTAMP(6)` fornece o instante UTC de cálculo, sem alterar relógio/configuração do servidor.

Retorna usuários totais/ativos, distribuições de indicação/vistoria/pagamento/Cashback/Pix, receita confirmada, pagamento pendente, Cashback disponível/pago, Pix pendente-processando/concluído e falhas comuns/definitivas. Não depende do worker nem chama provider.

### Frontend e fluxo operacional

React/TypeScript/Vite, Router, TanStack Query, React Hook Form/Zod, Vitest/Testing Library e ESLint; versões resolvidas no package-lock. CSS próprio, paleta solicitada, layouts responsivos, labels/foco, tabelas com rolagem, loading/erro/vazio, notificações e confirmação de cancelamento. Não há dados demonstrativos embutidos na aplicação; os dados fictícios aparecem exclusivamente nos testes e exemplos HTTP.

Rotas: `/login`, `/`, `/usuarios`, `/indicacoes`, `/vistorias`, `/pagamentos-vistoria`, `/cashbacks`, `/pagamentos-pix`, `/acesso-negado`. Todas, exceto login, exigem sessão; usuário comum vai a acesso negado. Token em memória/sessionStorage, nunca localStorage; logout/expiração/401 limpam sessão e cache, 403 redireciona. ProblemDetails é traduzido por status, sem reproduzir detail/payload externo. A policy no servidor é a barreira de autorização, não o estado do navegador.

Cliente → indicação por código → seleção/vínculo de vistoria → realização/conclusão → pagamento confirmado → geração/aprovação de Cashback → criação da ordem Pix. Seletores usam registros da API, sem digitar GUID. Ações incompatíveis com status ficam desabilitadas; o backend permanece autoridade final. Dados Pix podem ser cadastrados, substituídos (formulário vazio) ou removidos com confirmação; nunca recuperados em texto puro. Valores BRL, datas pt-BR, indicação de receita esperada versus recebida.

Desenvolvimento: API HTTP no perfil `http`/porta 5209 e `npm run dev` em src/Web; proxy Vite `/api`, sem CORS wildcard. `.env.example` configura somente destino local do proxy; segredos externos à árvore versionada. Instruções completas em `src/Web/README.md`, exemplos fictícios em `src/API/API.http`.

Limites: listagens integrais e filtros locais (sem paginação nesta etapa); sem refresh token, senha administrativa/role, cadastro público, preço automático, endpoint manual Pix, retry, webhook, deploy ou habilitação de worker. Criar ordem Pix não paga Cashback. SessionStorage exige manter a prevenção de XSS e a futura implantação sob HTTPS.

### Testes e CI

Acrescentados **42 casos HTTP/API**, **4 Application** e **5 MySQL**, preservando os 142 anteriores: inventário atual **147 integrações em 16 classes**. Máscaras dos cinco tipos, ausência 204, autorização em todas as rotas, IDs divergentes, Location, token, DI e não vazamento são cobertos. MySQL verifica dashboard vazio/estados/decimais, snapshots integrais sem mutação, ciphertext deliberadamente ilegível (prova de não descriptografia), ordenação com empate por ID e cancelamento.

Os testes OpenAPI de Cashback/Pix continuam proibindo endpoints financeiros diretos em seus respectivos módulos; seu filtro foi limitado ao módulo para permitir a nova confirmação administrativa de pagamento de vistoria. Nenhum teste foi removido. Os testes DadosPix passaram a simular a consulta cancelável do usuário.

Frontend: **24 testes** no limite HTTP, cobrindo sessão/admin/comum/401/403/logout, dashboard loading/sucesso/vazio/erro, filtros/edição, máscara e formulário vazio, indicação por código, transições de vistoria/pagamento/Cashback, criação/cancelamento Pix, ação desabilitada, validação e formatação. Não são apenas snapshots.

CI em `.github/workflows/ci.yml`: PR para main/push main, contents:read, cancelamento de runs antigos, timeouts e caches; jobs backend .NET 9, frontend Node 24 LTS e MySQL 8 descartável. O job MySQL usa credencial explicitamente efêmera do próprio container, sem banco fixo/conexão externa; script oficial e consulta final de ausência de bancos temporários. Sem deployment.

### Validação local registrada

- Restore: sucesso. Build final incremental: **0 erros, 0 warnings**, 17,78 s. O primeiro build completo registrou quatro warnings preexistentes de nulabilidade em Usuario/UsuarioService; não foram corrigidos nem ocultados.
- Direcionados: **146 aprovados**, 0 falhos/ignorados (55 Application, 85 API, 6 preflight); nenhum caso Domain correspondia a esse filtro.
- Suíte rápida: **552 aprovados**, 0 falhos/ignorados (132 Domain, 181 Application, 151 API, 88 Infrastructure).
- MySQL pelo script oficial, variável privada recarregada somente no processo: **147/147 aprovados**, 0 falhos/ignorados, 21 s, exit code 0. Fixture aplicou migrations existentes 001–013 em banco descartável; nenhuma migration nova.
- A verificação de metadados encontrou **cinco bancos descartáveis antigos**, com tabelas criadas em 09/09 e 11/09, anteriores à execução desta feature em 18/09. Não foram removidos manualmente. Não se afirma ausência global de resíduos no servidor; a suíte atual concluiu sem falha de descarte.
- Frontend: npm ci concluído, auditoria de dependências com zero vulnerabilidades; lint sem erros/warnings; 24/24 testes aprovados; TypeScript sem erros/warnings e build Vite aprovado. Rollup emitiu dois avisos sobre comentários PURE da dependência Zod; comentários removidos pelo bundler, não são warnings TypeScript. Revisão visual local da tela de login, sem credenciais.
- Resultados intermediários superados: referência Moq indevida no novo teste Infrastructure removida (mapeamento real não precisa de mock); asserção OpenAPI abrangente ajustada ao módulo; asserção monetária aceita o espaço não separável pt-BR; cleanup de ref do diálogo corrigido pelo lint; import da extensão de logging incluído. Falha inicial de carregamento esbuild no sandbox resolvida com permissão, sem bypass TLS.
- Zero Efí/OAuth/Pix real, dados de produção, alterações de permissões MySQL, fórmulas, leases ou habilitação de worker. Documentos históricos/binários preservados. Publicação somente em PR draft, sem liberação para produção.

Comandos de validação (direcionados são subconjunto, não somar com a suíte rápida):

```powershell
dotnet restore IndicaA2.slnx
dotnet build IndicaA2.slnx --no-restore
dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&(FullyQualifiedName~AdminWebPipelineTests|FullyQualifiedName~AdminReadServiceTests|FullyQualifiedName~Authorization|FullyQualifiedName~UsuarioServiceTests|FullyQualifiedName~DadosPixServiceTests|FullyQualifiedName~PagamentoVistoriaServiceTests|FullyQualifiedName~CashbackServiceTests|FullyQualifiedName~PagamentoPixServiceTests|FullyQualifiedName~MySqlIntegrationPreflightTests)" --logger "console;verbosity=minimal"
dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests" --logger "console;verbosity=quiet"
pwsh -NoProfile -File ./scripts/Invoke-MySqlIntegrationTests.ps1 -RequireMySql
# Em src/Web (npm local acessado pelo runtime disponibilizado no ambiente):
npm ci
npm run lint
npm run test -- --run
npm run build
git diff --check
```

## PR #34 — falhas transacionais sem triggers (2026-09-17)

A primeira execução real teve 141 testes, 133 aprovados, 8 falhos e 0 ignorados (20 s; comando 30,48 s, exit code 1), sem bancos descartáveis restantes. Sete cenários foram bloqueados na criação de triggers pela restrição de binary logging; um teste esperava o estado intermediário `EnvioPendenteRecuperacao` como resultado público, embora o orquestrador já recupere e aplique a confirmação.

Os sete cenários passam a injetar falhas por delegate interno e por instância nos stores de Infrastructure, disponível aos testes pelo `InternalsVisibleTo` existente. Construtores públicos e DI conservam comportamento no-op, sem flags globais, configuração, reflexão, pacote ou contrato público novo. Os callbacks são executados dentro da mesma conexão/transação: após claim, antes/depois da auditoria de Envio, após atualização do Pix e após auditorias de reconciliação. Exceções fictícias propagam pelo rollback existente; a expiração controlada altera o lease na mesma transação, cuja liberação condicional real falha e reverte também essa alteração.

Lease válido e expirado têm testes separados: válido aguarda sem mutação/provider; expirado recupera a mesma auditoria/tentativa/referência, faz um único Envio, aplica confirmação e retorna `Aplicado`. A reaplicação não paga novamente. A validação definitiva executou **142 integrações em 15 classes: 142 aprovadas, 0 falhas e 0 ignoradas**, em 19 s (comando completo em 26,04 s, exit code 0). O script aplicou as migrations no banco descartável temporário e não restaram bancos `indicaa2_test_*` ao final. Não foram alterados servidor, grants, binary log, migrations, worker, seletor, contratos ou regras financeiras; a execução anterior com triggers foi superada.

## PR #34 — ampliação integral da cobertura (2026-09-16)

- Temporização: seam interna de ticks, sem pacote/scheduler, mantendo `PeriodicTimer` em produção. Testes hospedados usam sinais determinísticos; cancelamento durante a espera encerra normalmente e o token é verificado antes de iniciar cada ID, inclusive se o serviço anterior retornar após cancelamento.
- Seleção: registros financeiros fictícios reais, snapshots SQL integrais, relógio MySQL para leases, ordenação `updated_at, id`, limites e leases parciais sem reparação. `Pendente` com lease não é estado normal: o seletor apenas o apresenta, e os stores recusam aquisição; lease parcial gera inconsistência explícita. Não há provider nem reparação automática.
- Migration 013: índice não único, colunas ordenadas e reaplicação controlada exclusivamente no banco descartável, comparando schema, constraints, índices e dados financeiros.
- Composição: seletor, orquestrador, Envio, reconciliação e aplicação reais; provider exclusivamente falso. Retomada preserva operação, tentativa e referência, troca token e rejeita o antigo durante o lease novo ativo. Dois ciclos selecionam o mesmo ID antes do claim, sincronizados com `TaskCompletionSource`; o segundo processa enquanto o provider do primeiro está bloqueado. Somente um Envio/efeito lógico/auditoria e uma aplicação financeira são permitidos. Provider liberado e ambas as tarefas observadas em `finally`, com timeout defensivo de dez segundos.
- `Pendente` com lease completo retorna `EstadoAlteradoConcorrentemente` após recusa do store (nenhuma aquisição/provider/mutação); marcadores parciais ou leases simultâneos lançam `InvalidOperationException`. O resultado neutro não normaliza nem repara a corrupção. Contratos, stores, fórmula de Cashback e migrations não foram alterados.
- Alteração de produção limitada à seam interna e ao cancelamento do worker: a espera do timer antes ficava fora do `catch` de cancelamento e faltava verificar o token entre IDs quando o serviço retornava após cancelamento. Os novos testes hospedados exigem encerramento bem-sucedido e ausência de processamento do próximo ID.

### Matriz de cobertura acrescentada

Os métodos abaixo são novos, salvo o teste existente de índice, que foi fortalecido. Nenhum teste anterior foi removido. Os testes MySQL usam somente dados fictícios no banco descartável da fixture; estão compilados, **não executados nesta revisão**.

| Garantia | Método de teste | Tipo |
|---|---|---|
| Primeiro tick, seletor falha sem encerrar, próxima seleção só no próximo tick, `exception = null` no logger | `Hospedado_PrimeiroTickIniciaUmCicloEFalhaDoSeletorAguardaProximoTick` | Hospedado sem MySQL |
| Sem ciclos sobrepostos; IDs sequenciais e deduplicados | `Hospedado_TicksDurantePagamentoNaoSobrepoemCiclosEItensSaoSequenciais` | Hospedado sem MySQL |
| Cancelamento durante espera sem erro | `Hospedado_CancelamentoDuranteEsperaEncerraComSucessoSemErro` | Hospedado sem MySQL |
| Cancelamento no item, com ou sem exceção do serviço, impede próximo ID | `Hospedado_CancelamentoDuranteItemNaoIniciaProximoNemRegistraErro` (dois casos) | Hospedado sem MySQL |
| Desabilitado não cria timer/escopo | `Hospedado_DesabilitadoNaoCriaEscopoNemTemporizador` | Hospedado sem MySQL |
| Configuração habilitada inválida falha no startup | `HostedService_ConfiguracaoHabilitadaInvalidaFalhaNoStartup` | Host sem MySQL |
| API desabilitada inicia sem resolver seletor/provider; processador scoped não capturado no singleton | `Api_DesabilitadaIniciaSemResolverSeletorOuProviderEProcessadorContinuaScoped` | HTTP em memória |
| Pendente/Processando selecionados, Falhou/Concluido/FalhaDefinitiva/Cancelado excluídos | `ObterCandidatosAsync_EstadosReaisSelecionaSomentePendenteEProcessandoSemMutacao` | MySQL |
| Lease válido de Envio excluído pelo relógio do MySQL | `ObterCandidatosAsync_LeaseEnvioValidoUsaRelogioMySqlENaoSeleciona` | MySQL |
| Lease válido de Consulta excluído pelo relógio do MySQL | `ObterCandidatosAsync_LeaseConsultaValidoUsaRelogioMySqlENaoSeleciona` | MySQL |
| Lease expirado de Envio selecionado e preservado | `ObterCandidatosAsync_LeaseEnvioExpiradoSelecionaSemLimpar` | MySQL |
| Lease expirado de Consulta selecionado e preservado | `ObterCandidatosAsync_LeaseConsultaExpiradoSelecionaSemLimpar` | MySQL |
| Token ou expiração isolados dos dois leases não são reparados | `ObterCandidatosAsync_LeasesParciaisSelecionaSemReparar` | MySQL |
| Limite exato, desempate por ID e ordem estável em duas leituras | `ObterCandidatosAsync_OrdenaPorUpdatedAtDepoisIdELimitaSemMutacao` | MySQL |
| Seleção preserva todas as colunas de Pix/Cashback/auditoria, incluindo ciphertext, nonce, tag, versão, tentativa, referência, leases e datas | `ObterCandidatosAsync_PreservaAuditoriaSnapshotsEMaterialCriptografico` | MySQL |
| Índice da fixture é não único em pagamentos_pix, ordem status/updated_at/id | `Migration013_DeveCriarIndiceSomenteComColunasEsperadas` (fortalecido) | MySQL |
| Reaplicação da migration 013 preserva colunas, constraints, demais índices e dados | `Migration013_AlteraSomenteIndiceEPreservaSchemaFinanceiroEDados` | MySQL |
| Recuperação com token novo, mesma operação/tentativa/referência, token antigo rejeitado e confirmação aplicada uma vez | `Ciclo_RecuperacaoConfirmadaLiquidaPixECashbackUmaVez` | MySQL |
| Falha confirmada não paga Cashback nem inicia retry | `Ciclo_RecuperacaoComFalhaConfirmadaNaoPagaNemIniciaRetry` | MySQL |
| Quinta falha recuperada torna-se definitiva, sem nova tentativa | `Ciclo_RecuperacaoQuintaFalhaTornaDefinitivaSemRetry` | MySQL |
| Pendente auditado sem Consulta imediata | `Ciclo_RecuperacaoPendenteMantemEvidenciaSemConsultaImediata` | MySQL |
| Indeterminado auditado sem Consulta imediata | `Ciclo_RecuperacaoIndeterminadaMantemEvidenciaSemConsultaImediata` | MySQL |
| Dois ciclos reais selecionam mesmo candidato; um claim/provider/efeito lógico/auditoria; Cashback pago no máximo uma vez | `CiclosConcorrentes_MesmoCandidatoTemUmEnvioUmaAuditoriaEUmPagamento` | MySQL |
| Pendente com lease completo/parcial/simultâneo recusa processamento sem provider nem mutação | `Ciclo_PendenteComLeaseIncompativelRecusaSemProviderNemReparacao` | MySQL |
| Falha controlada na atualização do Cashback reverte liquidação do Pix; evidência preservada permite aplicação posterior sem reenvio | `Ciclo_RecuperacaoConfirmadaComFalhaNoCashbackRevertePagamentoSemReenvio` | MySQL |

### Validação efetivamente executada

- `dotnet build IndicaA2.slnx`: sucesso em 49,97 s; zero erros, quatro warnings preexistentes de nulabilidade (três CS8618 em `Usuario`, um CS8604 em `UsuarioService`). A primeira tentativa em sandbox foi bloqueada ao ler `NuGet.Config`, antes da compilação; repetida com acesso autorizado, sem mudar código/configuração.
- Testes direcionados: **60 aprovados**, zero falhos/ignorados (25 Application, 17 API, 18 Infrastructure). Incluem os **6 testes de preflight** aprovados. Comando: `dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&(FullyQualifiedName~PagamentoPixProcessamentoServiceTests|FullyQualifiedName~PagamentoPixProcessamentoWorkerTests|FullyQualifiedName~PagamentoPixWorkerHospedadoTests|FullyQualifiedName~DependencyInjectionTests|FullyQualifiedName~MySqlIntegrationPreflightTests)" --logger "console;verbosity=normal"`. Durações totais por projeto: 8,0424 s, 12,5837 s e 14,2166 s, respectivamente (execução paralela, não somar).
- Suíte rápida: **506 aprovados**, zero falhos/ignorados; 132 Domain, 177 Application, 109 API e 88 Infrastructure. Comando: `dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests" --logger "console;verbosity=quiet"`. Durações informadas por DLL: 223 ms, 1 s, 5 s e 5 s, respectivamente. Exit code 0.
- Inventário real: **141 integrações MySQL em 15 classes**, 17 casos adicionais; confirmado pelo preflight e pela descoberta VSTest (`--list-tests --filter "Category=MySqlIntegration"`, sem executar integrações). A conexão `INDICA2_TEST_MYSQL_CONNECTION` está ausente: **141 pendentes**, nenhuma aprovada nesta revisão, nenhuma migration executada. Migration 013 continua pendente de validação real.
- `git diff --check`: sem erros. Zero Efí, OAuth, Pix real ou dados de produção. PR permanece draft; não há liberação financeira nem de produção.

## Worker Controlado de Processamento de PagamentoPix — PR #34

**Data:** 2026-09-15

O worker interno é um `BackgroundService` desabilitado por padrão. A configuração `PagamentoPix:ProcessamentoWorker` expõe somente `Habilitado`, `IntervaloSegundos` (5–3600 quando habilitado) e `TamanhoLote` (1–100 quando habilitado). Ele aguarda o primeiro `PeriodicTimer`, cria um escopo por ciclo, seleciona IDs de forma limitada e determinística e chama exclusivamente `IPagamentoPixProcessamentoService.ProcessarAsync`. A entrada pública do ciclo também respeita `Habilitado=false`, portanto não cria escopo, não consulta o seletor e não processa pagamentos quando desabilitado. O lote é sequencial e deduplicado; falhas do seletor ou de um ID são registradas de forma sanitizada e não bloqueiam o próximo tick ou os demais IDs.

`IPagamentoPixCandidatoProcessamentoStore` retorna somente `PagamentoPixId`. Sua consulta MySQL é somente leitura, parametrizada, ordenada por `updated_at` e `id`, limitada por configuração e avalia leases com `UTC_TIMESTAMP(6)`: seleciona `Pendente` e `Processando` sem lease válido ou com lease expirado, mas não seleciona `Falhou` ou estados terminais. Marcadores parciais não são reparados pelo seletor; a validação transacional posterior continua falhando fechada. A migration `013_add_processamento_idx_pagamentos_pix.sql` adiciona exclusivamente o índice `(status, updated_at, id)` e a fixture MySQL passou a aplicá-la.

O orquestrador continua sendo a única porta de recuperação do Envio com lease expirado. Ao receber `EnvioPendenteRecuperacao`, depois de uma reconciliação que não fez chamada externa, ele chama uma vez o serviço de Envio para assumir o lease existente e reutilizar a mesma auditoria, tentativa e referência idempotente. Resultado conclusivo é aplicado uma vez; resultado não conclusivo aguarda reconciliação posterior; perda concorrente de aquisição faz no máximo uma releitura delimitada. Não há loop, recursão, nova tentativa nem segunda chamada externa.

Os logs do worker registram somente evento, tipo da exceção e `PagamentoPixId`; mensagem arbitrária, identificador/código do provider, payload, chave Pix, connection string, token e credencial não são encaminhados ao logger. A cobertura MySQL inicial tinha testes de limite inválido, coleção vazia e índice da migration 013. O inventário histórico de **124 integrações em 14 classes** foi ampliado para **141 em 15 classes** conforme a matriz de 2026-09-16 acima; sua execução continua pendente. Não houve Efí real, OAuth real, Pix real ou dados financeiros de produção.

## Orquestração Unitária de Processamento de PagamentoPix — PR #33

**Data:** 2026-09-14

`IPagamentoPixProcessamentoService` recebe exclusivamente `PagamentoPixId` e avança a ordem em uma única etapa lógica. Ele coordena `IPagamentoPixEnvioService`, `IPagamentoPixReconciliacaoService` e `IPagamentoPixAplicacaoResultadoService`, sem acessar chave Pix, provider, stores, SQL, leases ou transação diretamente. O antigo claim isolado `TentarIniciarProcessamentoAsync` foi removido de `IPagamentoPixService`, `PagamentoPixService`, `IPagamentoPixRepository` e `PagamentoPixMySqlRepository`: o único caminho autorizado para iniciar Envio é `IPagamentoPixEnvioStore`, que persiste status, tentativa, auditoria e lease na mesma transação.

| Estado persistido | Decisão da execução | Limite externo |
|---|---|---|
| `Pendente` | Executa um único Envio; diante de evidência conclusiva aplica uma vez. | Somente Envio |
| `Processando` | Primeiro tenta aplicar evidência persistida; sem evidência, reconcilia uma vez e aplica novamente somente se conclusiva. | Somente Consulta |
| `Falhou` | Retorna aguardo de política formal de retry. | Nenhum |
| `Concluido` / `FalhaDefinitiva` | Retorna terminal e idempotente. | Nenhum |
| `Cancelado` | Retorna não aplicável. | Nenhum |

Resultados explícitos distinguem aplicação, terminalidade, Envio/Consulta em andamento, Envio pendente de recuperação, aguardo de resultado e aguardo de política de retry. Quando a aplicação efetiva resultado financeiro, o contrato inclui somente o enum provider-agnostic `ResultadoOperacao` (`Confirmado` ou `FalhaConfirmada`), permitindo distinguir conclusão, falha comum e falha definitiva pelo estado persistido sem expor chave Pix, payload, credencial, certificado ou token de lease. Quando o Envio não é adquirido, o orquestrador relê uma única vez o estado persistido: terminal, falha e cancelamento retornam seus resultados corretos; `Processando` entra no fluxo seguro de aplicação/reconciliação; `Pendente` permanece como `EstadoAlteradoConcorrentemente`, sem afirmar incorretamente que há Envio ativo. A execução nunca faz loop, polling, retry automático, segunda chamada externa ou transação própria; exceções e cancelamentos dos serviços especializados são propagados.

O serviço é `Scoped` no composition root, porém não há endpoint HTTP: ele é uma porta interna para o worker futuro. A proteção concorrente, os leases de cinco minutos pelo relógio MySQL, a idempotência da aplicação financeira e a chamada HTTP fora de transação permanecem nos serviços e stores já existentes.

Foram adicionados testes unitários de decisão por estado, cancelamento, exceções, limite de uma chamada externa, reavaliação concorrente e ausência de dados sensíveis no resultado; há também resolução de DI e integrações de composição para confirmação, falha confirmada nas tentativas iniciais e na quinta, lease ativo, consulta já persistida e concorrência de dois orquestradores. Os cenários antigos do claim isolado foram substituídos pelas integrações de `PagamentoPixEnvioMySqlStore`, que provam preparação transacional, rollback da auditoria, limite de tentativas e concorrência com auditoria/lease. O build concluiu com **0 erros e 1 warning preexistente de nulabilidade em `UsuarioService`**; os testes direcionados registraram **38 aprovados**, o preflight registrou **6 aprovados** e a suíte rápida registrou **490 aprovados**, todos sem falhas ou ignorados.

### Validação MySQL definitiva

O usuário executou manualmente as **121 integrações MySQL em 13 classes**: **121 aprovadas**, **0 falhas**, **0 ignoradas**, com duração dos testes de **28,5 segundos** e execução completa concluída com sucesso em **31,6 segundos**. Esse resultado supera a pendência anterior, limitada pela ausência de `INDICA2_TEST_MYSQL_CONNECTION` no processo de validação local. A composição real do orquestrador com Envio, Reconciliação, aplicação financeira, leases, concorrência e idempotência foi validada. Nenhuma chamada Efí, OAuth ou Pix real foi executada.

| Teste removido | Por que ficou inválido | Teste seguro substituto |
|---|---|---|
| `TentarIniciarProcessamentoAsync_*` em `PagamentoPixMySqlRepositoryIntegrationTests` | Alterava status/tentativa sem criar auditoria e lease, produzindo estado incompatível com o fluxo seguro. | `TentarPrepararEnvioAsync_QuandoPendente_DeveAlterarOrdemECriarAuditoriaNaMesmaTransacao`, `TentarPrepararEnvioAsync_QuandoInsercaoDaAuditoriaFalhar_DeveReverterClaim` e `ProcessarEnvioAsync_QuandoCincoExecutoresConcorrerem_DeveChamarProviderUmaUnicaVez` |
| `TentarIniciarProcessamentoAsync_*` em `PagamentoPixServiceTests` | O contrato Application que encaminhava o claim inseguro foi removido. | `PagamentoPixProcessamentoServiceTests.ProcessarAsync_QuandoPendenteEEnvioConfirmado_DeveAplicarSemReconcilia` e `ProcessarAsync_QuandoNaoAdquirirEOrdemPassarParaProcessando_DeveUsarReconciliaSegura` |

## Lease Persistente de Envio Pix — PR #32

**Data:** 2026-09-10

O fluxo de Envio Pix passou a possuir proprietário persistente. Antes desta etapa, a preparação registrava a operação de Envio e liberava a transação antes da chamada ao provider, mas não havia como distinguir o executor ainda ativo de um executor encerrado ou retardatário. Isso permitia que uma reconciliação futura consultasse prematuramente ou que um executor antigo tentasse finalizar uma auditoria já recuperada.

### Política aprovada

**Lease de Envio: 5 minutos, medidos pelo horário do MySQL.** A migration `012_add_envio_lease_pagamentos_pix.sql` adiciona somente `envio_lease_id` e `envio_lease_expira_em` em `pagamentos_pix`. Não há índice novo porque esta etapa não introduz seleção automática de candidatos. O script contém UP executável, DOWN comentado e a orientação de interromper executores antigos antes de aplicar ou reverter; não há backfill nem execução no startup.

Na preparação, a mesma transação bloqueia primeiro `pagamentos_pix`, consulta `UTC_TIMESTAMP(6)` após o lock, valida leases e auditoria, gera token opaco, atualiza `Processando`, incrementa a tentativa e cria o único Envio aberto. O provider só é chamado após o commit. A finalização bloqueia a mesma ordem e a auditoria, reavalia o horário MySQL, exige token e prazo válidos, grava resultado/metadados e limpa o lease na mesma transação. Token inválido, expirado ou de executor antigo não altera auditoria, PagamentoPix ou Cashback.

O lease do MySQL protege a coordenação persistida, mas isoladamente não impede que um executor antigo, pausado antes da chamada HTTP, retome depois de expirar. A recuperação externa é segura porque a Efí documenta que o mesmo `idEnvio` representa uma única transação, inclusive quando reenviado após erro de comunicação. No IndicA2, `operacoes_pagamento_pix.referencia_idempotente` é a chave persistida e o adapter a envia diretamente como `idEnvio`; a retomada valida e reutiliza exatamente esse valor, o mesmo `OperacaoPagamentoPixId` e a mesma tentativa.

Expiração não autoriza nova tentativa. Enquanto o lease de Envio estiver válido, a reconciliação retorna `EnvioEmAndamento`; com lease expirado e Envio aberto, retorna `EnvioPendenteRecuperacao`, sem limpar lease, criar Consulta, consultar provider ou alterar a auditoria. Uma invocação posterior do serviço de Envio assume um novo token no MySQL e recupera a mesma operação lógica. A aplicação financeira retorna `RequerReconciliacao` tanto para lease de Envio válido quanto expirado, Envio aberto, lease de reconciliação ou Consulta aberta.

Um Envio legado aberto é aquele sem `envio_lease_id`, sem `envio_lease_expira_em` e sem `finished_at`. Após a interrupção dos executores anteriores à migration 012, ele não é reenviado pelo fluxo de Envio: somente a reconciliação pode resolvê-lo. Sem evidência conclusiva, a reconciliação pode criar ou recuperar uma única Consulta; enquanto ela estiver em execução, esse Envio legado e a Consulta podem permanecer abertos simultaneamente de forma intencional. Outra reconciliação respeita o lease da Consulta e a aplicação financeira continua bloqueada. Com evidência conclusiva do ciclo atual, a reconciliação finaliza o mesmo Envio preservando resultado, `identificador_provider` e `codigo`, sem novo envio Pix.

Depois de uma resposta, exceção ou cancelamento do provider, a finalização auditável usa `CancellationToken.None`: o token original só controla a preparação e a chamada externa. A atualização condicional valida operação, pagamento, tipo, tentativa, referência, abertura e timestamps persistidos antes de gravar resultado e metadados; inconsistências falham fechadas e fazem rollback. Se essa persistência falhar, a falha permanece explícita e recuperável após a expiração. Nenhum caminho desta etapa liquida Cashback, cria nova tentativa, inicia retry automático ou mantém transação aberta durante HTTP.

### Auditorias incompatíveis

Um Envio aberto normal possui somente `resultado = NULL`, `identificador_provider = NULL`, `codigo = NULL` e `finished_at = NULL`. Qualquer valor prévio nesses campos torna a auditoria incompatível: a retomada falha fechada, não apaga nem sobrescreve metadados e não libera o lease. O SQL de finalização de Envio exige que esses campos persistidos sejam nulos; por isso não usa `COALESCE` para simular preservação inalcançável.

No fluxo normal com lease de Envio, `PagamentoPix.Processando` com Envio e Consulta simultaneamente abertos no ciclo atual é corrupção persistida. Envio e reconciliação lançam erro explícito antes de adquirir, substituir ou liberar leases; a aplicação financeira continua bloqueada sem alterar auditorias, leases, PagamentoPix ou Cashback. A exceção de compatibilidade é o Envio legado sem lease descrito acima: nele, a Consulta aberta é a única via de recuperação auditável. A recuperação de Envio a partir de Consulta conclusiva permanece distinta: ocorre somente na transação de reconciliação válida e copia os metadados conclusivos para o mesmo Envio.

### Evidência de idempotência externa

A evidência utilizada é a documentação oficial da Efí: <https://dev.efipay.com.br/docs/api-pix/envio-pagamento-pix/>. Ela define `PUT /v3/gn/pix/:idEnvio` como idempotente, orienta reutilizar o mesmo `idEnvio` após falha de comunicação e afirma que cada identificador representa uma única transação. O adapter atual usa `PUT /v3/gn/pix/{referencia_idempotente}`; testes HTTP simulados confirmam que a referência persistida ocupa diretamente o segmento `idEnvio` da rota.

### Cobertura e validação

- Os testes de `PagamentoPixEnvioService` verificam referência persistida, ausência de chave Pix no resultado, ausência de atualização financeira pelo serviço, finalização com `CancellationToken.None`, exceção/cancelamento auditados como `Indeterminado`, perda do lease sem reenvio e falha fechada para referência adulterada.
- As integrações de Envio verificam criação do token, expiração, recuperação da mesma auditoria sem incrementar tentativa nem criar segunda operação, idempotência lógica por `idEnvio`, rejeição do executor antigo, preservação do material criptográfico e limpeza do lease após finalização. O executor bloqueado é sempre liberado em `finally`, tanto o bloqueio interno quanto o aguardo da tarefa possuem timeout defensivo e toda tarefa iniciada é observada. A cobertura usa snapshots SQL brutos para auditorias propositalmente inválidas e comprova que a expiração induzida por trigger é revertida integralmente. A fixture MySQL aplica a migration 012 no banco temporário.
- Os testes de reconciliação cobrem `EnvioEmAndamento` e `EnvioPendenteRecuperacao`: nos dois casos o provider não é consultado nem uma Consulta é criada e o lease de Envio permanece intacto. Leases parciais ou simultâneos são validados separadamente pelos stores de Envio e Reconciliação e são preservados para regularização auditada; não são limpos nem substituídos. As integrações também cobrem a corrupção Envio + Consulta abertos simultaneamente, que agora falha explicitamente sem mutação.
- A aplicação financeira possui integrações específicas para lease de Envio válido e expirado: ambas retornam `RequerReconciliacao` e preservam PagamentoPix, Cashback, auditoria, token e expiração.
- Build: sucesso, **0 erros e 0 warnings**.
- Seleção sem MySQL de Envio, reconciliação, contrato do provider e adapter Efí: **70 aprovados**, 0 falhos, 0 ignorados (46 em `Application.Tests` e 24 em `Infrastructure.Tests`).
- Suíte rápida sem MySQL e sem Efí externo: **467 aprovados**, 0 falhos, 0 ignorados.
- A contagem estática é de **121 integrações MySQL em 13 classes**. Na validação estática anterior, essas coberturas permaneciam pendentes e nenhuma migration foi executada; esse registro é superado pela validação definitiva abaixo.
- Naquele processo anterior, `INDICA2_TEST_MYSQL_CONNECTION` não estava disponível; por isso as integrações não foram executadas nele. Não houve Efí real, OAuth real ou envio Pix real.

| Teste anterior | Motivo | Teste substituto |
|---|---|---|
| `ProcessarEnvioAsync_QuandoProviderResponder_DeveFinalizarAuditoriaSemAlterarPagamento` | A finalização genérica não é mais segura sem token. | `ProcessarEnvioAsync_QuandoProviderResponder_DeveFinalizarComMesmoLease` |
| `ProcessarEnvioAsync_QuandoProviderCancelar_DeveManterAuditoriaAbertaESemRetry` | Cancelamento agora tenta auditar `Indeterminado` pelo proprietário do lease. | `ProcessarEnvioAsync_QuandoProviderForCancelado_DeveRegistrarIndeterminadoESemPagamento` |
| `ProcessarEnvioAsync_QuandoProviderLancarExcecaoInesperada_DeveManterAuditoriaAberta` | Exceção agora tem finalização auditável condicionada ao token. | `ProcessarEnvioAsync_QuandoProviderFalhar_DeveRegistrarIndeterminadoComTokenNoneEPropagar` |
| `ProcessarEnvioAsync_QuandoFinalizacaoFalhar_NaoDeveReenviarPix` | A falha agora representa perda explícita de autorização do lease. | `ProcessarEnvioAsync_QuandoFinalizacaoPerderLease_NaoDeveReenviar` |
| `ProcessarEnvioAsync_QuandoMesmaOperacaoForRecuperada_DeveReutilizarReferenciaIdempotente` | Mock repetia artificialmente a mesma preparação e o mesmo lease após finalização. | `ProcessarEnvioAsync_QuandoLeaseExpirar_DeveReutilizarIdEnvioERejeitarExecutorAntigo` (MySQL com provider falso idempotente) |

| Garantia | Método de teste | Tipo |
|---|---|---|
| Executor antigo perde autorização após recuperação | `ProcessarEnvioAsync_QuandoLeaseExpirar_DeveReutilizarIdEnvioERejeitarExecutorAntigo` | MySQL |
| Aplicação bloqueia lease de Envio válido | `AplicarAsync_QuandoLeaseDeEnvioForValido_DeveExigirReconciliacaoSemMutacao` | MySQL |
| Aplicação bloqueia lease de Envio expirado | `AplicarAsync_QuandoLeaseDeEnvioExpirar_DeveExigirReconciliacaoSemMutacao` | MySQL |
| Reconciliação preserva lease válido | `ReconciliarAsync_QuandoLeaseDeEnvioForValido_DeveRetornarEnvioEmAndamentoSemConsulta` | MySQL |
| Reconciliação preserva lease expirado | `ReconciliarAsync_QuandoLeaseDeEnvioExpirar_DeveIndicarRecuperacaoSemConsulta` | MySQL |
| Envio normal com lease e Consulta abertos são inconsistência explícita | `TentarPrepararEnvioAsync_QuandoEnvioEConsultaEstiveremAbertos_DeveFalharSemMutacao` e `ReconciliarAsync_QuandoEnvioEConsultaAbertosComLeaseDeEnvio_DeveFalharSemMutacao` | MySQL |
| Token incorreto ou lease vencido não finaliza | `FinalizarEnvioAsync_QuandoTokenForIncorretoOuLeaseExpirar_DevePreservarAuditoriaAberta` | MySQL |
| Falha durante finalização reverte | `FinalizarEnvioAsync_QuandoAuditoriaOuLiberacaoDoLeaseFalhar_DeveReverterIntegralmente` e `FinalizarEnvioAsync_QuandoLeaseExpirarDuranteFinalizacao_DeveReverterIntegralmente` | MySQL |
| Auditoria adulterada falha fechada | `FinalizarEnvioAsync_QuandoAuditoriaAbertaForAdulterada_DeveFalharFechadoEPreservarDados` | MySQL |
| Leases incompatíveis bloqueiam a reconciliação | `ReconciliarAsync_QuandoLeasesForemParciaisOuSimultaneos_DeveFalharFechadoSemCriarConsulta` | MySQL |

Worker, seleção automática, retry automático, webhook, endpoint de disparo, Efí/OAuth/Pix real, produção e limpeza administrativa de registros legados continuam pendentes.

### Correção após execução MySQL interrompida

Uma execução MySQL intermediária foi interrompida com 16 erros antes de completar a validação. O diagnóstico mostrou que `PrepararConsultaAsync` rejeitava o Envio legado aberto antes de avaliar a Consulta aberta, o lease de reconciliação ou a evidência conclusiva do ciclo; por isso testes válidos de recuperação e concorrência não chegavam ao provider.

A correção preserva a falha fechada do fluxo de Envio para esse registro legado, mas permite que a reconciliação o trate exclusivamente por Consulta. Consulta ativa retorna `ConsultaEmAndamento`; Consulta abandonada com lease expirado recebe novo token e reutiliza a mesma auditoria; evidência conclusiva recupera o mesmo Envio sem chamar provider e sem alterar tentativa ou referência. A aplicação financeira permanece bloqueada enquanto o Envio, Consulta ou respectivos leases estiverem pendentes.

Foram reforçados os testes de recuperação do Envio a partir de evidência, de Consulta ativa e expirada, de bloqueio financeiro e de conflito conclusivo. As duas esperas concorrentes agora detectam sinal do provider ou término antecipado da reconciliação, possuem timeout defensivo de dez segundos, liberam o provider no `finally` e observam toda tarefa iniciada mesmo se uma asserção falhar. `TentarPrepararEnvioAsync_QuandoEnvioLegadoAbertoNaoTiverLease_DeveFalharSemReenviar` confirma que o fluxo de Envio não cria nova tentativa nem nova auditoria para o registro legado.

O resultado interrompido não é aprovação. Nesta correção, o build concluiu com 0 erros e 0 warnings; os testes unitários direcionados de Envio e Reconciliação registraram 35 aprovados; o preflight MySQL registrou 6 aprovados; e a suíte rápida registrou 467 aprovados, 0 falhos e 0 ignorados. A execução controlada então pendente das **121 integrações MySQL**, incluindo a migration 012, foi concluída posteriormente com aprovação total, conforme a validação definitiva abaixo. Não houve Efí real, OAuth real ou envio Pix real nesta etapa.

### Ajuste dos cenários revelados pela seleção MySQL direcionada

Uma execução MySQL direcionada registrou **41 testes: 38 aprovados, 3 falhos e 0 ignorados**, em aproximadamente 14 segundos. Esse é um resultado intermediário e não aprova a suíte MySQL.

Dois testes continham expectativas que deixaram de representar as invariáveis atuais, sem defeito de produção: a duplicidade prévia de Envio agora é detectada antes do claim e `Processando` sem Envio no ciclo atual é corrupção persistida, não estado terminal não elegível. O primeiro foi substituído por falha induzida por trigger durante a inserção da auditoria, depois da aquisição do claim, comprovando rollback integral; o segundo foi separado entre estados terminais válidos e a corrupção `Processando` sem Envio, que falha fechada e sem mutação.

A terceira falha era somente de teste: `GROUP_CONCAT` devolve `NULL` para histórico vazio e o snapshot fazia cast direto de `DBNull` para `string`. O snapshot agora representa o histórico vazio deterministicamente, preservando a comparação integral dos leases parciais ou simultâneos. O comportamento de produção, a migration 012, as regras financeiras e os leases foram preservados. O inventário estático passou para **121 integrações MySQL em 13 classes**; a execução completa então pendente foi posteriormente aprovada, conforme a validação definitiva abaixo.

Na validação local desta correção, o build concluiu sem erros e exibiu os quatro avisos de nulabilidade preexistentes em `Usuario`/`UsuarioService`; os testes unitários direcionados registraram **35 aprovados**, o preflight registrou **6 aprovados** e a suíte rápida registrou **467 aprovados**, todos sem falhas ou ignorados. Como `INDICA2_TEST_MYSQL_CONNECTION` estava ausente, as 121 integrações e a migration 012 não foram executadas. Não houve Efí, OAuth ou Pix real.

### Ajuste do snapshot da aplicação após execução MySQL completa

Uma execução intermediária das **121 integrações MySQL** registrou **119 aprovados, 2 falhos e 0 ignorados**. As únicas falhas foram `AplicarAsync_QuandoLeaseDeEnvioForValido_DeveExigirReconciliacaoSemMutacao` e `AplicarAsync_QuandoLeaseDeEnvioExpirar_DeveExigirReconciliacaoSemMutacao`.

Ambas ocorreram antes de `AplicarAsync`, durante a captura do snapshot da auditoria: o Envio aberto possui `resultado = NULL`, e o `CONCAT` SQL não representava esse nulo. Como `CONCAT` retorna `NULL` quando qualquer argumento é nulo, `GROUP_CONCAT` devolveu `NULL`, materializado como `DBNull`, e o cast para `string` lançou `InvalidCastException`. Isso não comprovou defeito na regra de produção.

O snapshot passou a representar `resultado` nulo explicitamente e a proteger o resultado vazio externo de `GROUP_CONCAT`, preservando ordenação, histórico integral e comparação antes/depois. Este resultado intermediário foi superado pela validação definitiva registrada a seguir.

### Validação MySQL definitiva do PR #32

A execução definitiva fornecida pelo usuário, com MySQL de testes configurado, concluiu com sucesso em **20,6 segundos**:

```text
Resumo do teste:
total: 121
falhou: 0
bem-sucedido: 121
ignorado: 0
duração: 19,7s
```

Esse resultado **supera** a execução intermediária de 121 testes com 119 aprovados e 2 falhos. A suíte validou o schema utilizado pela fixture, incluindo a migration 012, e os fluxos MySQL do PR #32: lease persistente de Envio, recuperação idempotente, bloqueio de aplicação e reconciliação, concorrência, rollback e rejeição de executor antigo. Os dois testes antes afetados pelo snapshot passaram: `resultado = NULL` possui representação determinística e não há cast inseguro de `DBNull`.

Não houve Efí real, OAuth real, envio Pix real, uso de dados financeiros de produção ou declaração sobre remoção de bancos temporários.

O PR #31 foi concluído por **Squash and merge** no commit `6c259642c0c95764ff1d73aa8640b6b946861ddf`.

## Validação Definitiva — PR #31

**Data:** 2026-09-09

Esta seção consolida a validação definitiva do PR #31 e **supera os resultados intermediários de investigação registrados abaixo**. Eles permanecem no documento somente como histórico do diagnóstico.

### Resultados confirmados

- Build limpo no HEAD validado: sucesso, **0 erros** e **0 warnings**.
- Preflight MySQL: **6 aprovados**, 0 falhos, 0 ignorados.
- Stores e reconciliação Pix: **33 aprovados**, 0 falhos, 0 ignorados, em 15,7 segundos.
- Suíte MySQL oficial (`pwsh -NoProfile -File .\scripts\Invoke-MySqlIntegrationTests.ps1 -RequireMySql`): **105 executados, 105 aprovados, 0 falhos, 0 ignorados**; testes em 16,0 segundos e comando em 17,0 segundos. O preflight real executou um único `SELECT 1`, criou banco temporário exclusivo, aplicou as migrations 001 a 011 e validou a migration 011 e o lease persistente contra MySQL real.
- Suíte rápida, sem MySQL e sem integrações Efí: **463 executados, 463 aprovados, 0 falhos, 0 ignorados**; testes em 44,1 segundos, comando em 69,9 segundos e exit code 0.

### Correções confirmadas

- `CHAR(36)` pode ser materializado pelo MySqlConnector como `Guid`; os stores usam `ObterGuid`/`ObterGuidOpcional` e o snapshot de integração usa a mesma extensão.
- O timeout concorrente anterior era efeito da falha de materialização antes do sinal do provider, não uma regra de timeout inadequada.
- O lease de reconciliação permanece em cinco minutos, medidos pelo MySQL; a recuperação reutiliza a mesma Consulta aberta e bloqueia finalização por executor antigo.
- A recuperação preserva `identificador_provider` e `codigo`; a aplicação financeira permanece atômica e idempotente.
- O preflight impede execução acidental das 105 integrações sem configuração MySQL explícita.

### Segurança e escopo

Não houve Efí real, OAuth real, envio Pix real, uso de dados financeiros de produção ou liberação para produção. O MySQL foi utilizado exclusivamente pela suíte de integração. O PR continua draft. Não foi fornecida confirmação independente sobre a inexistência posterior de bancos temporários; portanto, esta documentação não declara essa verificação.

## Compatibilidade de Materialização GUID no MySQL — PR #31

**Data:** 2026-09-09

A primeira execução real das integrações MySQL identificou que o `MySqlConnector` pode materializar colunas `CHAR(36)` como `Guid`. Leituras que assumiam `GetString` causavam `InvalidCastException` antes de alcançarem as regras exercitadas pelos testes.

Os stores de aplicação de resultado e reconciliação passaram a usar `MySqlDataReaderExtensions.ObterGuid` e `ObterGuidOpcional`, que aceitam a materialização `Guid` ou texto válido e rejeitam `Guid.Empty`. O snapshot de `usuario_indicador_id` no teste de integração também passou a usar a mesma extensão. Leituras de campos realmente textuais — referência idempotente, identificador do provider, código e snapshots `CONCAT` — permanecem textuais.

O timeout observado em duas reconciliações concorrentes foi consequência da exceção de materialização ocorrer antes de o provider sinalizar a consulta; o timeout não foi alterado. **Registro intermediário superado:** a validação completa posterior das 105 integrações MySQL foi concluída com aprovação total, conforme a seção de validação definitiva.

## Execução Controlada de Integrações MySQL — PR #31

**Data:** 2026-09-08

As **105 integrações MySQL** existentes, distribuídas em 13 classes, passaram a usar a categoria única `MySqlIntegration`. Elas permanecem intactas; nenhuma asserção de persistência, concorrência ou schema foi removida.

O atributo existente apenas verificava a presença de `INDICA2_TEST_MYSQL_CONNECTION` por caso e atribuía `Skip`. Isso causava 105 testes ignorados, mas **não abria conexão, não aplicava migration e não possuía retry**. A fixture única é responsável por criar o banco temporário e aplicar scripts somente quando integrações de fato são selecionadas.

### Comandos oficiais

Suíte rápida, sem MySQL e sem Efí externo:

```powershell
dotnet test IndicaA2.slnx --no-build --no-restore --filter "Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests" --logger "console;verbosity=quiet"
```

Suíte exclusiva MySQL, depois de `dotnet build`:

```powershell
# Execução local opcional
pwsh -NoProfile -File .\scripts\Invoke-MySqlIntegrationTests.ps1

# Ambiente em que MySQL é obrigatório
pwsh -NoProfile -File .\scripts\Invoke-MySqlIntegrationTests.ps1 -RequireMySql
```

O script requer **PowerShell 7.4 ou superior**. Ele valida a connection string com `MySqlConnectionStringBuilder`, mas gera o marcador SHA-256 pelo **texto original** de `INDICA2_TEST_MYSQL_CONNECTION`; a fixture usa o mesmo texto original. O marcador efêmero é herdado somente pelo processo de teste, não é persistido nem exibido e evita uma segunda sondagem da fixture.

Sem variável, o modo opcional retorna `0` com prefixo `SKIPPED`; `-RequireMySql` retorna `2` com erro explícito. Ambos encerram antes de `dotnet test`, conexão, migration, escrita ou retry. Com variável, o script executa um único `SELECT 1` de preflight e, apenas se aprovado, uma única execução de `Category=MySqlIntegration`; falha no preflight retorna código diferente de zero e não inicia bootstrap. Não existem retries automáticos, descoberta de credenciais, criação automática de container ou tentativa de outra connection string. Variável ausente significa **integrações não executadas**, nunca aprovadas.

As integrações podem ser descobertas pelo VSTest para aplicação do filtro, mas não são executadas nem contabilizadas como ignoradas na suíte rápida. Isso preserva zero conexões, migrations, escritas, retries e integrações MySQL contabilizadas como aprovadas.

### Cobertura e validação

- Testes unitários com probe falso confirmam: variável ausente = zero conexões; chamadas repetidas = uma sondagem; falha = bootstrap não iniciado; marcador textual não canônico determinístico; os dois modos do script não chamam `dotnet`; e classificação/cobertura = 13 classes e 105 casos preservados.
- Build: sucesso, 0 erros e 4 avisos de nulabilidade preexistentes em `Usuario`/`UsuarioService`, fora deste escopo.
- A descoberta atual do VSTest lista **463 casos**: 457 testes anteriores + 6 testes de preflight. O resultado histórico 461 ocorreu quando existiam quatro testes de preflight; durante a investigação foram listados 462 após a inclusão do quinto; esta correção adicionou o sexto para validar os códigos de saída do script. Nenhum teste anterior deixou de ser descoberto.
- Preflight específico: 6 aprovados, 0 falhos, 0 ignorados. **Registro intermediário superado:** essa execução apresentou 434 aprovados e 29 falhos. Uma execução limpa posterior da mesma suíte registrou 463 aprovados, 0 falhos e 0 ignorados. Nenhuma alteração de código da API faz parte dos commits corretivos desta etapa; portanto, esta documentação não atribui uma causa definitiva às falhas intermediárias.
- `INDICA2_TEST_MYSQL_CONNECTION` permaneceu ausente: MySQL, migrations, Efí, OAuth e Pix real não foram executados.

## Lease de Reconciliação e Preservação da Auditoria — PR #31

**Data:** 2026-09-08

### Política aprovada

**Lease de reconciliação: 5 minutos, medidos pelo horário do MySQL.**

A migration `011_add_reconciliacao_lease_pagamentos_pix.sql` adiciona somente `reconciliacao_lease_id CHAR(36) NULL`, `reconciliacao_lease_expira_em DATETIME(6) NULL` e índice da expiração em `pagamentos_pix`. UP executável e DOWN comentado estão no próprio script; nenhum script é executado no startup. Não há nova tabela, status financeiro, renovação automática ou retry.

A revisão anterior bloqueava toda Consulta com `finished_at IS NULL`, sem distinguir um executor vivo de um processo que caiu. A nova coordenação bloqueia primeiro `pagamentos_pix`, depois a auditoria, usando `UTC_TIMESTAMP(6)`. Um horário novo é consultado depois de esperar pelos locks. Cada aquisição/retomada gera um novo Guid opaco.

- Lease válido com Consulta aberta: retorna `ConsultaEmAndamento`, sem provider.
- Lease expirado com uma Consulta aberta: substitui o token e reutiliza **o mesmo Id de Consulta**, preservando início e referência.
- Sem Consulta aberta e sem lease válido: adquire lease e persiste uma Consulta antes de liberar a transação e chamar o provider.
- Mais de uma Consulta aberta, ciclo inconsistente ou conclusões conflitantes: erro explícito, sem liquidação.
- Evidência conclusiva existente: dispensa provider; recupera o Envio com metadados persistidos. Se houver uma Consulta abandonada com lease expirado, assume token, encerra essa Consulta como `Indeterminado` e libera o lease na mesma transação.
- Pagamento que saiu de `Processando`: não prepara Consulta nem chama provider.

Expiração torna a ordem **elegível** para uma próxima reconciliação; não agenda sua execução. Uma consulta HTTP antiga pode continuar após a expiração, mas perdeu a autorização para escrever. Não é iniciado envio Pix.

### Finalização e falhas

`FinalizarConsultaAsync` valida PagamentoPix, token, prazo e o Id da única Consulta aberta do ciclo atual sob locks. Resultado e metadados passam pela validação de `OperacaoPagamentoPix.Finalizar`. Consulta, recuperação do Envio e liberação condicional do lease são uma transação. Token antigo/expirado, operação diferente ou pagamento terminal não autorizam escrita. A liberação também exige lease ainda válido no relógio do MySQL; se expirar durante a finalização, ocorre rollback.

Provider com exceção/cancelamento: tenta finalizar Consulta como `Indeterminado` com `CancellationToken.None`, libera somente o token ainda válido e propaga a falha. Se persistir a finalização falhar, a operação fica auditável e pode ser retomada após a expiração. Nenhum caminho liquida dinheiro ou reconsulta automaticamente.

O Envio recuperado passa a receber `identificador_provider` e `codigo` junto do resultado e datas. Valores nulos/brancos não apagam metadados válidos. Datas finais são UTC, nunca anteriores ao início persistido. Snapshots, AES-GCM, AAD, referência idempotente, tentativa e `created_at` não são alterados.

### Aplicação financeira

Qualquer marker de lease (ativo **ou expirado pendente**) ou Consulta aberta bloqueia a aplicação com `RequerReconciliacao`. A aplicação não recupera leases nem altera auditoria. Sob a mesma ordem de locks, as entidades são reidratadas pelos materializadores existentes; `PagamentoPix.ConfirmarConclusao()`, `PagamentoPix.RegistrarFalha()` e `Cashback.RegistrarPagamento()` executam as regras de Domain antes dos updates condicionais. A confirmação persiste PagamentoPix e Cashback atomicamente; falha do Cashback reverte o PagamentoPix. Não há dependência de provider na aplicação financeira.

### Implantação e limite para registros legados

Antes do UP/DOWN, interromper executores antigos: versões anteriores não validam tokens. A migration não faz backfill e não altera auditorias existentes. Uma Consulta legada aberta sem lease, ou um lease parcialmente preenchido, é inconsistência explícita e exige regularização auditada separada; não se presume que esteja abandonada. Não foi executada migration nem saneamento em banco real nesta tarefa.

### Cobertura restaurada/substituída

Nenhum teste existente no HEAD `f313f0c` foi apagado. Cenários que antes decidiam sobre mocks de histórico na Application foram transferidos para testes dos stores com MySQL, pois a decisão agora deve ocorrer dentro da transação. Os testes de Application verificam contrato, propagação, falhas, cancelamento, token e ausência de escritas diretas. A tabela compara com `ad0c284` (parent de `f313f0c`); prefixos **R:** = `ReconciliarAsync_`, **A:** = `AplicarAsync_`, exceto `Servico_`.

| Teste removido anteriormente | Motivo | Teste restaurado/substituto |
|---|---|---|
| R: QuandoIdForVazio_NaoDeveAcessarDependencias | Renomeado, preservado | ReconciliarAsync_QuandoIdentificadorForVazio_DeveRejeitar (Application) |
| R: QuandoPagamentoNaoExistir_DeveLancarExcecaoEspecifica | Preservado | Mesmo nome (Application) |
| R: QuandoStatusNaoForProcessando_DeveRetornarNaoAplicavel | Decisão movida ao store sob lock | EstadosNaoAplicaveis_DevePreservarHistoricoSemProvider (MySQL, todos os estados) |
| R: QuandoProcessandoSemAuditoria_DeveLancarInconsistenciaSemConsultar | Decisão movida ao store | HistoricoInconsistente_DeveRejeitarReconciliacaoEAplicacaoSemProvider (ausente) |
| R: QuandoHistoricoJaForConclusivo_NaoDeveConsultar | Decisão movida ao store | ReconciliarAsync_QuandoEnvioAtualForConclusivo_NaoDeveConsultar (MySQL) |
| R: QuandoConsultaConclusivaDoCicloAtualExistir_DeveRecuperarEnvioAberto | Recuperação agora transacional | ReconciliarAsync_QuandoConsultaConclusivaExistir_DeveRecuperarEnvioAtualAbertoSemConsultarProvider (MySQL; metadados, datas e snapshots) |
| R: QuandoRecuperacaoDoEnvioConcorrer_DeveAceitarMesmoResultadoOuRejeitarConflito | Token substitui finalização direta concorrente | LeaseExpirado_DeveReutilizarConsultaERejeitarExecutorAntigo; FinalizacaoConflitante_DeveFalharFechadoSemLiquidacao |
| R: QuandoTentativaAnteriorFalhou_DeveConsultarSomenteATentativaAtual | Teste com persistência real | ReconciliarAsync_QuandoTentativaAnteriorFalhou_DeveConsultarESomenteResolverEnvioAtual |
| R: QuandoConsultaConclusivaForDeCicloAnterior_DeveConsultarTentativaAtual | Teste com persistência real | ReconciliarAsync_QuandoConsultaConclusivaForAnteriorAoEnvioAtual_DeveIgnoraLa |
| R: QuandoConsultaDoCicloAtualForConclusiva_NaoDeveConsultarNovamente | Teste com persistência real | Mesmo nome (MySQL) |
| R: QuandoCicloAtualTiverResultadosConclusivosConflitantes_DeveLancarInconsistencia | Decisão sob lock | HistoricoInconsistente_DeveRejeitarReconciliacaoEAplicacaoSemProvider (conflito) |
| R: QuandoEnvioDaTentativaAtualEstiverAusente_DeveLancarInconsistencia | Decisão sob lock | HistoricoInconsistente_DeveRejeitarReconciliacaoEAplicacaoSemProvider (ausente) |
| R: QuandoHouverMaisDeUmEnvioDaTentativaAtual_DeveLancarInconsistencia | MySQL impede esse estado pela UNIQUE existente | UnicidadeEnvio_DeveImpedirCicloComDoisEnviosPersistidos |
| R: QuandoEnvioAnteriorEstiverAberto_DeveLancarInconsistencia | Decisão sob lock | HistoricoInconsistente_DeveRejeitarReconciliacaoEAplicacaoSemProvider (anterior-aberto) |
| R: QuandoResultadoForConclusivo_DeveFinalizarSomenteEnvioAtual | Teste com persistência real | ReconciliarAsync_QuandoTentativaAnteriorFalhou_DeveConsultarESomenteResolverEnvioAtual |
| R: QuandoConsultaAntigaEstiverAberta_NaoDeveFinalizaLa | Teste com persistência real | ConsultaAntigaAberta_DevePermanecerIntactaAoFinalizarCicloAtual |
| R: QuandoEnvioEstiverAberto_DeveAuditarConsultaEMapearResultado | Mantidos os quatro resultados | ReconciliarAsync_QuandoConsultaForPreparada_DeveChamarProviderUmaVezEFinalizarAuditoria (Application) e integrações de Confirmado/Pendente |
| R: QuandoConsultaAnteriorEstiverAberta_DevePermitirNovaConsulta | Semântica antiga violava exclusividade; retomada agora reutiliza operação | LeaseExpirado_DeveReutilizarConsultaERejeitarExecutorAntigo; DuasReconciliacoes_DeveManterUmaConsultaVivaEAuditoriaAntesDoProvider |
| R: QuandoAdicionarConsultaFalhar_NaoDeveConsultarProvider | Preparação passou ao store | ReconciliarAsync_QuandoPreparacaoFalhar_NaoDeveChamarProvider |
| R: QuandoProviderCancelarOuFalhar_DeveManterConsultaAberta | Agora finaliza Indeterminado e libera token quando ainda válido; crash continua recuperável | FalhaOuCancelamentoDoProvider_DeveAuditarIndeterminadoEPermitirConsultaPosterior e unitários de exceção/cancelamento |
| R: QuandoFinalizacaoDaConsultaFalhar_NaoDeveConsultarNovamente | Acrescida prova de rollback e retomada | ReconciliarAsync_QuandoFinalizacaoFalhar_NaoDeveReconsultarOuEscreverForaDoLease; FalhaNaFinalizacao_DeveReverterAuditoriaERecuperarMesmaConsultaAposExpiracao |
| R: QuandoCancelamentoForSolicitadoAposResposta_DeveFinalizarConsultaSemCancelar | Mantida finalização com CancellationToken.None | ReconciliarAsync_QuandoCancelamentoAposResposta_DevePersistirComTokenNone |
| R: QuandoFinalizacaoConcorrenteDoEnvioOcorrer_DeveAceitarMesmoResultadoOuRejeitarConflito | Finalização única protegida por token e transação | LeaseExpirado_DeveReutilizarConsultaERejeitarExecutorAntigo; FinalizacaoConflitante_DeveFalharFechadoSemLiquidacao |
| A: QuandoIdentificadorForVazio_DeveRejeitar | Asserção ampliada | AplicarAsync_QuandoIdentificadorForVazio_DeveRejeitarSemAcessarDependencias |
| A: QuandoPagamentoNaoExistir_DeveLancarExcecaoEspecifica | Preservado | Mesmo nome (Application) |
| A: QuandoCicloNaoTiverResultadoConclusivo_DeveRetornarSemResultado | Decisão movida ao store | AplicarAsync_QuandoStoreNaoEncontrarEvidencia_DeveRetornarSemResultado; integração de tentativa anterior com ciclo Pendente |
| A: QuandoEnvioAtualEstiverAusente_DeveFalharFechado | Decisão sob lock | HistoricoInconsistente_DeveRejeitarReconciliacaoEAplicacaoSemProvider (ausente) |
| A: QuandoEnvioAtualEstiverDuplicado_DeveFalharFechado | Garantia definitiva da UNIQUE | UnicidadeEnvio_DeveImpedirCicloComDoisEnviosPersistidos |
| A: QuandoEnvioAnteriorEstiverAberto_DeveFalharFechado | Decisão sob lock | HistoricoInconsistente_DeveRejeitarReconciliacaoEAplicacaoSemProvider (anterior-aberto) |
| A: QuandoResultadoConclusivoForDeTentativaAnterior_DeveIgnoraLo | Teste com persistência real | AplicarAsync_QuandoResultadoConclusivoForDeTentativaAnterior_NaoDeveAplicarCicloAtual |
| A: QuandoConsultaConclusivaDoCicloAtualExistirEEnvioEstiverAberto_DeveRequererReconciliacao | Verifica auditoria imutável no MySQL | AplicarAsync_QuandoEnvioAbertoComConsultaConclusiva_DeveExigirReconciliacao |
| A: QuandoCicloAtualPossuirResultadosConclusivosConflitantes_DeveFalharFechado | Rollback verificado | AplicarAsync_QuandoEvidenciasConclusivasConflitarem_NaoDeveAlterarEstadoFinanceiro |
| A: QuandoConfirmado_DeveCoordenarConclusaoEPagamento | Transições Domain na transação | AplicarAsync_QuandoConfirmado_DeveConcluirPagamentoEPagarCashbackAtomicamente |
| A: QuandoFalhaConfirmada_DeveRegistrarFalhaSemAlterarCashback | Ampliado para tentativas 1, 2, 3, 4 e 5 | AplicarAsync_QuandoFalhaConfirmada_DeveAtualizarSomentePagamento |
| A: QuandoStoreIndicarAplicacaoConcorrenteJaConcluida_DeveSerIdempotente | Mantido e reforçado | AplicarAsync_QuandoStoreInformarJaAplicado_DeveSerIdempotente; AplicarAsync_QuandoCincoExecutoresConcorrerem_DeveSerIdempotente |
| A: QuandoResultadoJaEstiverPersistidoDeFormaCoerente_DeveSerIdempotente | Reexecução no MySQL | AplicarAsync_QuandoExecutadoNovamenteAposConfirmacao_DeveRetornarJaAplicadoSemAlterarAuditoria |
| A: QuandoEstadoFinanceiroForParcialOuIncompativel_DeveFalharFechado | Estado real persistido | AplicarAsync_QuandoEstadoParcialOuIncompativel_DeveFalharFechado |
| A: QuandoSnapshotsFinanceirosDivergirem_DeveFalharFechado | Restauradas três divergências | AplicarAsync_QuandoSnapshotsDivergirem_DeveFalharAntesDoStore (beneficiário, valor, cashback) |
| A: Servico_NaoDeveDependerDeIPixProvider | Asserção ampliada | Servico_NaoDeveDependerDeIPixProviderOuAuditoria |

Novos testes específicos incluem expiração durante a finalização com rollback, duas reconciliações com provider bloqueável, recuperação da mesma Consulta, token antigo, falha ao finalizar auditoria, lease ativo/expirado bloqueando aplicação, referência/snapshots preservados e metadados nulos sem perda. Concorrência usa `TaskCompletionSource`; expiração é controlada por SQL somente no banco temporário de testes.

### Validação desta revisão

- `dotnet build`: sucesso, 0 erros e 0 warnings na execução final. Um build anterior desta revisão exibiu o aviso preexistente em `UsuarioService`; não foi corrigido fora do escopo.
- Suíte final: **562 testes**, **457 aprovados**, **0 falhos**, **105 ignorados**. Domain: 132 aprovados; Application: 150; Infrastructure: 82 aprovados e 105 ignorados; API: 93 aprovados.
- `INDICA2_TEST_MYSQL_CONNECTION` não estava disponível no processo. Os 105 testes de integração foram ignorados; não há validação real MySQL nesta execução. A migration 011 e os testes de concorrência/rollback aguardam essa validação em banco temporário.
- Testes externos Efí e diagnóstico TLS excluídos; zero OAuth, Efí ou Pix real. Nenhum banco real foi utilizado.
- `git diff --check`: sem erros. `git status --short` e `git diff` revisados antes do staging explícito e do único commit local; sem push, merge ou alteração do PR.

Comando da suíte final (inclui os testes específicos de aplicação/reconciliação):

```powershell
dotnet test IndicaA2.slnx --no-build --no-restore --filter "FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests" --logger "console;verbosity=quiet"
```

## Coordenação Persistente entre Reconciliação e Aplicação de Resultado Pix

**Data:** 2026-09-04

### Corrigido

- A decisão financeira deixou de depender da auditoria lida antes da transação. `PagamentoPixAplicacaoResultadoMySqlStore` bloqueia a linha de `pagamentos_pix`, relê e bloqueia o histórico do ciclo atual e somente então decide se pode aplicar a evidência.
- `PagamentoPixReconciliacaoMySqlStore` prepara a `Consulta` na mesma ordem de bloqueio persistente. Ele confirma que a ordem ainda está `Processando`, que não há Consulta atual aberta, que não surgiu evidência conclusiva nem conflito e só então insere a auditoria e faz commit. A chamada ao provider continua depois do commit.
- Uma Consulta atual aberta faz a aplicação retornar `RequerReconciliacao`, sem alterar `PagamentoPix`, `Cashback` ou auditoria. Se a aplicação concluir primeiro, uma reconciliação posterior retorna `NaoAplicavel` e não consulta o provider.
- Evidências `Confirmado` e `FalhaConfirmada` conflitantes no ciclo atual continuam falhando fechadas. A validação financeira também exige que `UsuarioBeneficiarioId` e `UsuarioIndicadorId` coincidam e que a falha resulte em `Falhou` somente nas tentativas 1–4 ou `FalhaDefinitiva` somente na quinta.
- A aplicação não recebeu provider, não chama `EnviarAsync` nem `ConsultarAsync`, não cria/finaliza auditoria e não altera snapshots criptográficos ou a tentativa.

### Testes

- Adicionada cobertura de Application para resultados da decisão persistente e para a preparação segura da reconciliação.
- Adicionada integração MySQL determinística com provider bloqueável: enquanto a Consulta preparada permanece aberta, a aplicação retorna `RequerReconciliacao`; após a auditoria ser finalizada, a aplicação usa o histórico completo e liquida o resultado.
- Nesta execução local, a suíte aplicável registrou 531 testes: 442 aprovados, 0 falhos e 89 integrações MySQL ignoradas porque `INDICA2_TEST_MYSQL_CONNECTION` não estava disponível no processo. Testes externos e diagnósticos Efí foram excluídos. O build preservou um aviso preexistente de nulabilidade em `UsuarioService`.

## Aplicação Segura do Resultado de PagamentoPix

**Data:** 2026-09-04

### Implementado

- `IPagamentoPixAplicacaoResultadoService` aplica exclusivamente uma evidência conclusiva já persistida na auditoria. A entrada é somente o identificador da ordem: nenhum chamador informa arbitrariamente se o pagamento foi confirmado ou recusado.
- A evidência é limitada ao ciclo da tentativa atual: há exatamente um `Envio` cujo número corresponde a `QuantidadeTentativas`, e somente `Consulta` iniciada depois desse envio participa do ciclo. Evidências conclusivas anteriores são histórico e não decidem a tentativa atual; conflito entre `Confirmado` e `FalhaConfirmada` falha fechado.
- Auditoria aberta não é modificada por este caso de uso. Se uma Consulta conclusiva existir enquanto o Envio atual permanecer aberto, o resultado é `RequerReconciliacao`, preservando a responsabilidade da reconciliação de recuperar a auditoria.
- `Cashback.RegistrarPagamento()` formaliza a única nova transição de domínio: `Disponivel → Pago`, idempotente em `Pago` e proibida a partir de `Pendente` ou `Cancelado`.
- `Confirmado` efetiva `PagamentoPix.Processando → Concluido` e `Cashback.Disponivel → Pago` em uma transação MySQL. `FalhaConfirmada` efetiva somente `PagamentoPix.Processando → Falhou` ou `FalhaDefinitiva`, conforme a tentativa, preservando o Cashback `Disponivel`.
- `PagamentoPixAplicacaoResultadoMySqlStore` bloqueia as linhas envolvidas, valida snapshots financeiros, usa updates condicionais e reverte a transação quando qualquer etapa não pode ser concluída. Reexecuções concorrentes observam o estado final coerente e retornam resultado idempotente.
- Não há chamada a `IPixProvider`, criação/finalização de `OperacaoPagamentoPix`, migration, endpoint, worker, webhook ou retentativa automática.

### Testes

- Cobertura de Domain para a transição `Disponivel → Pago`, idempotência, estados proibidos, `UpdatedAt` e preservação de snapshots.
- Cobertura de Application para ciclo atual, histórico anterior, inconsistências, estados parciais, aplicação confirmada, falha até a quinta tentativa, idempotência, snapshots e ausência de provider/auditoria mutável.
- Integrações MySQL condicionais para confirmação atômica, falha, quinta tentativa, rollback induzido, concorrência com cinco executores, idempotência, preservação de material criptográfico/auditoria, histórico anterior e conflito conclusivo.

### Pendente

- Política de retry após `Falhou`, seleção automática de pagamentos, recuperação operacional, worker, webhook, produção e observabilidade financeira.

## Reconciliação Segura de PagamentoPix

**Data:** 2026-09-03

### Implementado

- IPagamentoPixReconciliacaoService reconcilia uma ordem pelo seu identificador somente quando ela permanece em Processando. Os demais estados retornam resultado explícito Não Aplicável, sem consultar provider.
- O caso de uso usa o histórico persistido de OperacaoPagamentoPix como evidência. O Envio da tentativa atual é identificado por NumeroTentativaEnvio igual a QuantidadeTentativas; sua ausência, duplicidade ou Envio aberto de tentativa anterior são inconsistências explícitas, sem chamada externa.
- Somente um resultado conclusivo Confirmado ou FalhaConfirmada pertencente ao ciclo da tentativa atualmente Processando retorna Resultado Já Conclusivo. Consultas do ciclo atual são as iniciadas após o Envio atual; resultados e consultas de tentativas anteriores permanecem histórico append-only, e evidências conclusivas conflitantes no ciclo atual são inconsistência explícita.
- Quando ainda não há evidência conclusiva, uma nova OperacaoPagamentoPix de Consulta é criada e persistida antes da única chamada a IPixProvider.ConsultarAsync. A referência continua canônica, derivada de PagamentoPixId.ToString(N), e a consulta não incrementa tentativa.
- A resposta provider-agnostic finaliza a auditoria de Consulta como Confirmado, FalhaConfirmada, Pendente ou Indeterminado. A persistência ocorre mesmo quando há cancelamento tardio do chamador após a resposta.
- Consulta conclusiva pode finalizar o único Envio aberto correspondente. Pendente ou Indeterminado preservam esse Envio aberto. Em concorrência, a primeira finalização vence; resultado igual já persistido é benigno, resultado incompatível é inconsistente.
- Evidência conclusiva já persistida no ciclo atual também recupera o Envio atual que tenha permanecido aberto, reutilizando seus metadados seguros sem criar nova Consulta nem chamar o provider.
- Não há novo envio, retentativa automática, endpoint, worker, webhook, migration ou alteração do adapter Efí. PagamentoPix permanece Processando e Cashback não é alterado.

### Testes

- Testes de Application cobrem estados não aplicáveis, inexistência, histórico ausente ou conclusivo, auditoria antes da consulta, quatro resultados, referência, consulta aberta anterior, falhas/cancelamento, finalização concorrente e ausência de mutação financeira.
- Integrações MySQL condicionais usam repositories reais e provider falso para confirmar auditoria de Consulta, resolução conclusiva de Envio aberto, manutenção de Envio aberto quando Pendente e múltiplas consultas históricas.

### Pendente

- Aplicação do resultado conclusivo ao PagamentoPix, coordenação PagamentoPix.Concluido com Cashback.Pago, política de FalhaConfirmada e retentativas, seleção automática de candidatos, recuperação de operações abertas, worker, webhook, observabilidade e produção.

## Orquestração Segura de Envio PagamentoPix

**Data:** 2026-09-02

### Implementado

- A porta transacional IPagamentoPixEnvioStore prepara uma tentativa de envio em uma única transação MySQL: faz o claim condicional da ordem elegível, incrementa a tentativa e insere a OperacaoPagamentoPix aberta de tipo Envio.
- PagamentoPixEnvioMySqlStore só confirma a transação quando claim e auditoria são persistidos. Falha na inserção da auditoria reverte o estado da ordem e o contador de tentativas; não existe estado Processando sem operação de envio correspondente.
- PagamentoPixEnvioService é um caso de uso separado de PagamentoPixService. Ele verifica a existência da ordem, solicita a preparação atômica, recarrega e confere a consistência persistida e somente então chama IPixProvider.EnviarAsync.
- Cada tentativa adquirida executa uma chamada ao provider. O resultado provider-agnostic é mapeado explicitamente para Confirmado, FalhaConfirmada, Pendente ou Indeterminado e finaliza a auditoria uma única vez com identificador e código opacos opcionais.
- Se o claim não for adquirido, não há chamada externa. Se o provider lançar exceção, for cancelado após a preparação ou a finalização da auditoria falhar, não ocorre novo envio, não há rollback financeiro e a inconsistência/operação aberta fica disponível para reconciliação futura.
- Após qualquer resposta do provider, PagamentoPix permanece Processando; Cashback não é alterado. Não são chamados ConfirmarConclusao nem RegistrarFalha nesta etapa.

### Testes

- Testes de Application cobrem inexistência, preparação não adquirida, snapshots do request, referência idempotente, os quatro mapeamentos de resultado, cancelamento, exceção do provider, falha de finalização, chamada única e ausência de mutação da ordem.
- Integrações MySQL condicionais cobrem preparação atômica, rollback por colisão de auditoria, quinta tentativa, estados não elegíveis, preservação do material criptográfico e cinco executores concorrentes com um único envio por provider simulado.

### Pendente

- Reconciliação e recuperação de operações abertas, aplicação do resultado ao PagamentoPix, coordenação atômica de PagamentoPix.Concluido com Cashback.Pago, webhook, worker, retentativas pós-reconciliação, observabilidade e produção.

## Auditoria Persistente de Operações de PagamentoPix

**Data:** 2026-09-02

### Implementado

- `OperacaoPagamentoPix` registra, antes de uma futura chamada externa, uma operação provider-agnostic de `Envio` ou `Consulta`, vinculada ao `PagamentoPix` e à sua `ReferenciaIdempotente` canônica (`PagamentoPixId.ToString("N")`).
- Envios registram o número da tentativa já adquirida; consultas não criam nem incrementam tentativa financeira.
- A auditoria é append-only: vínculo, tipo, referência, tentativa e início são imutáveis. Uma operação aberta pode ser finalizada uma única vez com `Confirmado`, `FalhaConfirmada`, `Pendente` ou `Indeterminado`, além de identificador e código opacos opcionais do provider.
- A migration `010_create_operacoes_pagamento_pix.sql` cria `operacoes_pagamento_pix` com FK restritiva, índices para histórico cronológico e operações abertas, e unicidade de `PagamentoPixId + NumeroTentativaEnvio`. O `NULL` das consultas permite múltiplas reconciliações para a mesma ordem.
- `OperacaoPagamentoPixMySqlRepository` usa SQL parametrizado, materialização UTC, consulta de operações abertas e finalização condicional por `finished_at IS NULL`. Apenas a primeira finalização vence; a segunda recebe `false` e não sobrescreve o histórico.
- Nenhuma chave Pix, token, certificado, payload HTTP, credencial, stack trace ou URL de webhook é persistida nesse registro.

### Pendente

- Continua pendente a orquestração que chama `IPixProvider`, webhook próprio, reconciliação, recuperação de operações abertas, worker, retentativa, coordenação de `PagamentoPix`/`Cashback`, produção e observabilidade financeira.
- A auditoria não altera o estado de `PagamentoPix` nem de `Cashback` e não é a fonte de verdade desses estados.

## Adapter Efí Pix — Sandbox/Homologação

**Data:** 2026-08-31

### Implementado

- `EfiPixProvider` na Infrastructure implementa `IPixProvider` por `HttpClient` direto. A SDK EfiPay não foi adicionada: a documentação oficial atual define envio em v3, enquanto a POC anterior registrou ambiguidade em v2.
- O envio usa `PUT /v3/gn/pix/{idEnvio}` com o escopo `pix.send`; a consulta/reconciliação usa `GET /v2/gn/pix/enviados/id-envio/{idEnvio}` com o escopo `gn.pix.send.read`. Em ambos, `idEnvio` é exatamente `ReferenciaIdempotente`.
- OAuth usa `POST /oauth/token`, Basic Auth e cache de token em memória por escopo. O cache respeita `expires_in`, renova antes da expiração e serializa refresh concorrente, sem persistir ou registrar token.
- O handler HTTP do adapter carrega somente certificado P12/PFX externo com chave privada e `DefaultKeySet`, para mTLS inclusive no OAuth. Não há bypass de validação TLS, certificado versionado nem configuração de produção.
- `EfiPixOptions` falha fechada quando o ambiente não é `Sandbox`/`Homologacao` ou a base não é `https://pix-h.api.efipay.com.br`. Credenciais e certificado são configuração comum; a chave Pix do pagador é externa e exigida somente no envio.
- `REALIZADO` é traduzido para `Confirmado`; `REJEITADO`, para `FalhaConfirmada`; `EM_PROCESSAMENTO`, para `Pendente`; status desconhecido, timeout, transporte, JSON inválido, `409`, `429` e `5xx` resultam em `Indeterminado`. No envio, `400`, `404` e `422` documentados como rejeição/validação anterior à criação resultam em `FalhaConfirmada`; na consulta, somente `404` é ausência conclusiva.

### Testes

- Cobertura HTTP sem internet para OAuth, URL e métodos das rotas oficiais, payload, Bearer, referência idempotente, cache e renovação por expiração, concorrência de refresh, cancelamento, quatro resultados e ausência de dados sensíveis em resultado/exceção.
- Testes externos condicionais de consulta e envio em sandbox: ausência das variáveis obrigatórias resulta em teste ignorado, nunca aprovado sem chamada real. O envio exige chaves distintas para `INDICA2_EFI_SANDBOX_CHAVE_PIX_PAGADOR` e `INDICA2_EFI_SANDBOX_CHAVE_PIX_FAVORECIDO`; valores, tokens, certificado e corpo sensível não são registrados.

### Validação de homologação

- OAuth e mTLS foram confirmados contra a base de homologação.
- Consulta real pelo mesmo `idEnvio` foi confirmada.
- Envio de homologação de R$ 0,01 foi confirmado; o callback POST da Efí foi observado em receptor temporário, sem incorporar esse receptor à arquitetura.
- Não há repetição automática de envio após resultado indeterminado.

### Pendente

- Webhook próprio do IndicA2, autenticação e validação adequadas do callback em produção, persistência/auditoria de tentativas financeiras e reconciliação confiável continuam pendentes.
- Também permanecem pendentes o tratamento de ordens `Processando` após crash, coordenação confiável entre `PagamentoPix.Concluido` e `Cashback.Pago`, rotina/worker de processamento, desenho de retentativas após reconciliação, configuração/validação de produção e observabilidade financeira definitiva.
- Não foram criados worker, endpoint de processamento, webhook próprio, migration, configuração de produção ou coordenação automática de `PagamentoPix`/`Cashback`.

### Referências oficiais

- https://dev.efipay.com.br/docs/api-pix/envio-pagamento-pix/
- https://dev.efipay.com.br/docs/api-pix/credenciais/

## Fronteira do Provider Financeiro Pix

**Data:** 2026-08-28

### Implementado

- Porta `IPixProvider` na Application, em `Application.Interfaces.Providers`, com contratos internos de envio e consulta para uma futura Infrastructure fornecer o adapter financeiro.
- `PixEnvioRequest` recebe somente snapshots já resolvidos: `PagamentoPixId`, `Valor`, `TipoChavePix` e `ChavePix`. A `ReferenciaIdempotente` é derivada internamente como `PagamentoPixId.ToString("N")`; a mesma ordem preserva a mesma referência em qualquer tentativa ou reinicialização.
- `PixConsultaRequest` reconcilia a mesma ordem pela mesma referência idempotente. Não há rotina, worker, endpoint ou alteração automática de estado nesta etapa.
- `PixProviderResult` diferencia `Confirmado`, `FalhaConfirmada`, `Pendente` e `Indeterminado`. Os dois últimos exigem reconciliação e não representam falha confirmada nem autorizam retentativa automática. O contrato inicial expõe apenas identificador e código opcionais; não transporta mensagem técnica para evitar risco de vazamento acidental.
- `PixEnvioRequest` não é DTO de API e sua representação textual omite a `ChavePix`. O resultado não expõe chave Pix, `EndToEndId` nem tipos específicos de provider.

### Testes

- Cobertura para referência estável de 32 caracteres hexadecimais, repetição, ordens distintas, independência de cultura, consulta pela mesma referência e ausência de chave Pix no `ToString` do request.
- Cobertura da semântica dos quatro resultados e do contrato de envio/consulta com `CancellationToken`, sem referência à SDK Efí na Application.

### Pendente

- A orquestração que usa o adapter, webhook próprio, rotina automática de reconciliação, coordenação de `PagamentoPix.Concluido` com `Cashback.Pago` e auditoria de tentativas continuam pendentes.

## Registro histórico superado — Claim Atômico de Processamento de PagamentoPix

**Data:** 2026-08-26

Esta seção descreve o mecanismo anterior, removido no PR #33. Ele não deve ser usado: o início seguro de Envio agora é exclusivamente `IPagamentoPixEnvioStore`, com auditoria e lease persistidos na mesma transação.

### Implementado

- **Registro histórico superado:** o antigo `IPagamentoPixRepository.TentarIniciarProcessamentoAsync` e sua orquestração correspondente na Application foram removidos porque não criavam auditoria nem lease. O início de Envio é exclusivamente transacional por `IPagamentoPixEnvioStore`.
- Claim atômico por `UPDATE` condicional e parametrizado no MySQL: somente uma linha elegível recebe `status = Processando`, incremento de `quantidade_tentativas` e novo `updated_at` na mesma operação.
- `true` significa que uma linha foi afetada e o executor adquiriu a ordem; `false` significa que a ordem existente perdeu ou não pôde obter o claim, condição esperada de concorrência e não exceção.
- Os estados elegíveis são centralizados no Domain e permanecem `Pendente` e `Falhou`; `Processando`, `Concluido`, `FalhaDefinitiva` e `Cancelado` não podem ser readquiridos.
- O limite permanece cinco: a quinta tentativa pode ser adquirida e fica `Processando`; não há sexta tentativa e `FalhaDefinitiva` continua sendo definida apenas pela transição de falha do Domain.
- O claim altera somente `status`, `quantidade_tentativas` e `updated_at`. Snapshots, material AES-GCM, AAD `PagamentoPix:v1`, `created_at` e Cashback não são modificados.

### Testes

- Cobertura de Application para pagamento inexistente, resultado de claim não adquirido e propagação de `CancellationToken`.
- Integrações MySQL condicionais para estados elegíveis e recusados, quinta tentativa, limite máximo, dois/cinco/dez executores concorrentes, preservação de snapshots/material criptográfico, Cashback e cancelamento.

### Pendente

- Provider financeiro, Efí, Pix real, webhook, confirmação financeira e alteração coordenada de `PagamentoPix`/`Cashback` continuam fora do escopo.

## API Administrativa de PagamentoPix

**Data:** 2026-08-26

### Implementado

- `PagamentosPixController` em `api/pagamentos-pix`, integralmente protegido pela policy `Administrador`.
- Criação exclusiva por `POST /api/pagamentos-pix/por-cashback/{cashbackId}`, sem corpo financeiro: o caso de uso deriva beneficiário, valor e Dados Pix a partir do cashback.
- Consultas administrativas por ID, cashback e beneficiário; a criação responde `201 Created` com `Location` para `GET /api/pagamentos-pix/{id}`.
- Cancelamento por `PATCH /api/pagamentos-pix/{id}/cancelar`, reutilizando a transição já definida no Domain. `IPagamentoPixService.CancelarAsync` apenas orquestra a entidade e a persistência, sem criar regra financeira nova.
- `PagamentoPixResponseDto` permanece seguro: não expõe `ChavePix`, ciphertext, nonce, tag, versão criptográfica ou qualquer segredo.
- `PagamentoPixNaoEncontradoException` é mapeada para `404`; regras de domínio, incluindo duplicidade, Dados Pix ausentes e transições inválidas, permanecem em `422` pelo handler global.
- OpenAPI documenta todas as operações protegidas por Bearer e a API não expõe rotas de processamento, envio, pagamento, confirmação, retentativa ou webhook.

### Testes

- Cobertura unitária de controller e Application para criação, consultas, cancelamento, `CancellationToken` e ausência de dados sensíveis no DTO.
- Cobertura HTTP real com `WebApplicationFactory` para `201 Created`, `Location`, `200`, `404`, `422`, `401`, `403`, acesso administrativo e OpenAPI protegido.

### Pendente

- Provider financeiro, Efí, envio Pix real, webhook, confirmação financeira e transição coordenada para `Cashback.Pago`.
- Concorrência de processamento é requisito bloqueante antes da integração com provider financeiro; nenhuma solução foi escolhida nesta etapa.

## Infrastructure — Persistência MySQL Segura de PagamentoPix

**Data:** 2026-08-25

### Implementado

- Migration `009_create_pagamentos_pix.sql` e tabela `pagamentos_pix`, com `UNIQUE(cashback_id)` (`uq_pagamentos_pix_cashback_id`) como garantia definitiva da cardinalidade `Cashback 1 → 0..1 PagamentoPix`.
- FKs restritivas para `cashbacks` e `usuarios`, sem `ON DELETE CASCADE`. Ordens de pagamento não possuem remoção física ou lógica nesta etapa.
- `PagamentoPix.Reidratar`, que preserva integralmente identificadores, snapshots, estado, tentativas e timestamps sem executar transições, recalcular valores ou normalizar novamente a chave Pix.
- `PagamentoPixMySqlRepository`, com SQL parametrizado, propagação de `CancellationToken`, consultas por ID, cashback e beneficiário; a materialização descriptografa a chave e reidrata a entidade de forma controlada.
- O snapshot de `ChavePix` é protegido em repouso por `IDadosPixProtector`/`AesGcmDadosPixProtector`, reutilizando AES-256-GCM com chave externa de 32 bytes, nonce de 12 bytes, tag de 16 bytes e `encryption_version`. Não foi criado algoritmo ou segredo novo.
- O snapshot criptografado de PagamentoPix é autenticado também por AAD contextual `PagamentoPix:v1`, composto por `Id`, `CashbackId`, `UsuarioBeneficiarioId`, `Valor` e `TipoChavePix`, serializados deterministicamente. Isso impede a troca íntegra de ciphertext, nonce e tag entre ordens distintas.
- Após a inserção, snapshots e material criptográfico são imutáveis. `AtualizarAsync` altera somente `status`, `quantidade_tentativas` e `updated_at`; não recria ciphertext, nonce ou tag.
- Somente a violação da constraint `uq_pagamentos_pix_cashback_id` é traduzida para `PagamentoPixJaExisteException`; demais erros de integridade, inclusive FKs e outras duplicidades, são propagados pelo MySQL.
- Registro scoped de `IPagamentoPixRepository` em `AddInfrastructure`.

### Testes

- Cobertura de reidratação e das combinações válidas ou inválidas entre status e tentativas.
- Cobertura de DI, bootstrap condicional do schema, migration, colunas, `UNIQUE`, FKs restritivas, ausência de cascade, snapshots imutáveis, roundtrip criptografado, ausência de plaintext, adulteração de ciphertext/nonce/tag, troca de material entre ordens, alteração de snapshots autenticados e tradução específica de duplicidade.

### Pendente

- API de PagamentoPix, provider, envio Pix real, confirmação financeira, atualização de Cashback para `Pago`, Efí, webhook, OAuth, mTLS, rotação criptográfica e auditoria detalhada de tentativas.
- Antes do envio Pix real, será necessário definir concorrência otimista ou mecanismo equivalente para impedir dois workers de processarem a mesma ordem simultaneamente. Nenhuma estratégia foi escolhida nesta etapa.

## PagamentoPix — Domain e Application

**Data:** 2026-08-25

### Implementado

- Entidade `PagamentoPix` como ordem interna de saída financeira para um `Cashback`, com snapshots imutáveis de `CashbackId`, `UsuarioBeneficiarioId`, `Valor`, `TipoChavePix` e `ChavePix`.
- A criação recebe somente `CashbackId`: o service exige `Cashback.Disponivel`, usa `Cashback.Valor` e `Cashback.UsuarioIndicadorId`, obtém os Dados Pix atuais do beneficiário e não altera o Cashback.
- Cardinalidade funcional `Cashback 1 → 0..1 PagamentoPix`: a Application consulta uma ordem existente por cashback antes de criar. A garantia definitiva de concorrência continua planejada para a Infrastructure, por `UNIQUE(cashback_id)`.
- Estados `Pendente`, `Processando`, `Concluido`, `Falhou`, `FalhaDefinitiva` e `Cancelado`. A tentativa é contabilizada quando iniciada; há no máximo cinco tentativas e a quinta falha resulta em `FalhaDefinitiva`, sem sexta tentativa automática.
- `ConfirmarConclusao` existe somente no Domain para futura integração financeira confiável. Não há caso de uso público que simule provider e nenhuma transição altera `Cashback` para `Pago`.
- `IPagamentoPixRepository`, `IPagamentoPixService`, `PagamentoPixService`, `PagamentoPixResponseDto` sem `ChavePix` e `PagamentoPixMapper` manual.

### Testes

- Cobertura de criação, snapshots, validações, transições, cancelamento idempotente, cinco tentativas, FalhaDefinitiva, consultas, duplicidade, Dados Pix ausentes, `CancellationToken` e garantia de que a criação não atualiza o Cashback.

### Pendente

- API, provider Pix, envio real, confirmação financeira, atualização de Cashback para `Pago`, Efí, webhook, OAuth, mTLS e auditoria detalhada de tentativas.

## Infrastructure — Persistência MySQL Segura de Dados Pix

**Data:** 2026-08-25

### Implementado

- Migration `008_create_dados_pix.sql` e tabela `dados_pix`, com `UNIQUE(usuario_id)` como garantia definitiva da cardinalidade `Usuario → 0..1 DadosPix` e FK restritiva para `usuarios`.
- `DadosPixMySqlRepository`, com SQL parametrizado, `CancellationToken`, inserção, consulta por usuário, atualização e remoção física da configuração Pix. A remoção é segura nesta etapa porque pagamentos futuros terão snapshot próprio.
- `AesGcmDadosPixProtector` na Infrastructure, usando AES-256-GCM com chave de 32 bytes, nonce aleatório de 12 bytes, tag autenticada de 16 bytes e `encryption_version = 1`.
- O banco persiste somente `chave_pix_ciphertext`, `chave_pix_nonce`, `chave_pix_tag` e `encryption_version`; `ChavePix` nunca é persistida em texto puro. Cada escrita gera material criptográfico novo.
- A chave mestra é externa ao banco e ao repositório: a resolução aceita `DadosPixEncryption:Key` ou `INDICA2_DADOS_PIX_ENCRYPTION_KEY`, em Base64 com 32 bytes. A chave não está em `appsettings` versionado, migrations ou logs.
- `DadosPix.Reidratar`, que preserva `Id`, `UsuarioId`, `TipoChavePix`, chave já descriptografada e timestamps sem normalizar nem executar comportamento de domínio.
- Violação exclusivamente de `uq_dados_pix_usuario_id` é traduzida para `DadosPixJaExisteException`; demais erros de constraint continuam sendo propagados.

### Testes

- Cobertura unitária para roundtrip autenticado, nonce por escrita, tamanhos de nonce/tag, chave inválida, material adulterado e ausência de plaintext no material persistível.
- Cobertura de reidratação de Dados Pix e integração MySQL condicional para schema, `UNIQUE`, FK, ciphertext, update com novo material, remoção, concorrência, chave em texto puro e adulteração criptográfica.

### Pendente

- API de Dados Pix, PagamentoPix, tentativas de pagamento, Efí, providers financeiros, Pix real, webhook, OAuth e mTLS.

## Dados Pix do Usuário — Domain e Application

**Data:** 2026-08-24

### Implementado

- Entidade `DadosPix`, enum `TipoChavePix`, contrato `IDadosPixRepository`, DTOs de entrada e resposta, mapper manual, `IDadosPixService` e `DadosPixService`.
- Cada usuário pode possuir zero ou uma configuração ativa de Dados Pix. A ausência é válida: a consulta retorna `null` para um usuário existente sem chave e a remoção repetida é idempotente.
- São aceitas chaves `Cpf`, `Cnpj`, `Email`, `Telefone` e `Aleatoria`. CPF e CNPJ têm formato removido, são armazenados somente com dígitos e validam os dígitos verificadores; e-mail é normalizado; telefone brasileiro é armazenado somente com dígitos incluindo o código de país `55`; chave aleatória é um `Guid` canônico.
- O serviço valida a existência do usuário, cria ou substitui a configuração existente, permite remoção e propaga `CancellationToken` em todos os acessos ao repositório de Dados Pix.
- Testes de Domain e Application cobrem invariantes, normalizações, CPF/CNPJ válidos e inválidos, e-mail, telefone, chave aleatória, ausência opcional, cadastro, atualização, remoção idempotente e propagação de `CancellationToken`.

### Decisões

- Dados Pix não alteram cadastro, login, indicação, geração de Cashback, Cashback `Pendente` ou `Disponivel`.
- `Cnpj` formaliza a extensão dos tipos de chave Pix originalmente previstos, sem alterar a cardinalidade ou os fluxos existentes.
- A futura Infrastructure de Dados Pix deverá persistir `ChavePix` criptografada em repouso. O algoritmo, a gestão de chaves e a implementação concreta permanecem fora do escopo desta etapa.
- Uma futura ordem de `PagamentoPix` deverá fazer snapshot de `UsuarioBeneficiarioId`, `Valor`, `TipoChavePix` e `ChavePix`; alterar Dados Pix não poderá modificar pagamentos históricos.
- Foi formalizada, apenas para implementação futura, a cardinalidade `Cashback 1 → 0..1 PagamentoPix`. Uma ordem poderá ter até cinco tentativas de envio; após a quinta falha, deverá ficar em `FalhaDefinitiva`, sem sexta tentativa automática, mantendo o Cashback `Disponivel` até intervenção administrativa.

### Pendente

- Infrastructure, migration/tabela, API, controller, persistência, `PagamentoPix`, tentativas, provider, Efí, Pix, webhook, OAuth e mTLS.
- O Cashback somente será marcado como `Pago` por confirmação real e confiável de pagamento futuro; criar uma ordem não altera seu status.
- A próxima Infrastructure de Dados Pix deverá aplicar `UNIQUE(usuario_id)` como garantia definitiva da cardinalidade 0..1, persistir `ChavePix` sempre criptografada em repouso — nunca em texto puro nem em logs completos — e oferecer reidratação controlada que preserve `Id`, `UsuarioId`, `TipoChavePix`, `ChavePix` descriptografada, `CreatedAt` e `UpdatedAt` sem executar comportamentos de domínio.

## API Administrativa de Cashback

**Data:** 2026-08-24

### Implementado

- `CashbacksController` em `api/cashbacks`, integralmente protegido pela policy `Administrador`.
- `POST /api/cashbacks/por-pagamento/{pagamentoVistoriaId}` gera cashback somente pelo identificador do pagamento e responde `201 Created` com `Location` para a consulta por ID.
- Consultas administrativas por ID, pagamento, indicador e coleção completa; aprovação e cancelamento retornam `204 No Content`.
- O handler global mapeia `CashbackNaoEncontradoException` e `PagamentoVistoriaNaoEncontradoException` para `404`; duplicidades e demais regras de domínio seguem o padrão `422` já existente.
- OpenAPI e testes HTTP cobrem Bearer, 401, 403, acesso administrativo e a ausência de rotas de Pix/pagamento.

### Decisões

- A API não recebe valores, percentual, status, indicação ou beneficiário: esses dados continuam derivados por `CashbackService` a partir de `PagamentoVistoriaId`.
- Não há endpoint para `Pago`; `Disponivel` continua significando aprovação administrativa, e `PagamentoPix`/Efí continuam futuros.

## Cashback — Persistência MySQL

**Data:** 2026-08-21

### Implementado

- Migration `007_create_cashbacks.sql`, com tabela `cashbacks`, `DECIMAL(12,2)` para os valores monetários, `DECIMAL(5,4)` para o percentual, status como `INT` e timestamps `DATETIME(6)`.
- `Cashback.Reidratar`, que preserva todos os snapshots financeiros e timestamps históricos sem recalcular valores nem executar transições de domínio.
- `CashbackMySqlRepository` com SQL parametrizado, consultas por identificador, pagamento, usuário indicador e coleção completa; a materialização preserva GUIDs, decimais, status e UTC.
- Atualização limitada a `status` e `updated_at`, mantendo `IndicacaoId`, `PagamentoVistoriaId`, `UsuarioIndicadorId`, `ValorTotalPago`, `Percentual` e `Valor` imutáveis após a inserção.
- `UNIQUE uq_cashbacks_pagamento_vistoria_id`, que é a garantia definitiva contra concorrência para um pagamento gerar no máximo um cashback. Somente a violação dessa constraint é traduzida em `CashbackJaExisteException`.
- FKs restritivas de `cashbacks` para `indicacoes`, `pagamentos_vistoria` e `usuarios`, sem cascades e sem qualquer saneamento automático de dados.
- Registro scoped de `ICashbackRepository` em `AddInfrastructure`, cobertura de reidratação, DI, bootstrap e integração MySQL condicional.

### Decisões

- Percentual, `ValorTotalPago` e `Valor` são snapshots históricos. A reidratação aceita, por exemplo, percentual histórico de `0.15m` sem substituí-lo pela regra vigente de 20%.
- A aprovação continua manual: `Pendente → Disponivel`. `Disponivel` não representa dinheiro pago; `Pago` segue reservado ao futuro `PagamentoPix`.

### Pendente

- API de Cashback, `PagamentoPix`, Pix, Efí, providers financeiros, webhook, OAuth e mTLS continuam fora do escopo.

## Cashback — Domain e Application

**Data:** 2026-08-21

### Implementado

- Entidade `Cashback` com snapshots financeiros de `ValorTotalPago`, `Percentual` e `Valor`, criada exclusivamente a partir da cadeia `PagamentoVistoria → VistoriaId → Indicacao → UsuarioIndicadorId`.
- `PagamentoVistoria.Valor` somente é aceito como `ValorTotalPago` quando o pagamento está `Confirmado`; pagamentos `Pendente` e `Cancelado` são rejeitados.
- Percentual inicial centralizado em `20%`, cálculo interno com `decimal` e arredondamento para duas casas com `MidpointRounding.AwayFromZero`.
- `Cashback` nasce `Pendente`; aprovação manual muda para `Disponivel`; cancelamento é permitido em `Pendente` ou `Disponivel`; as duas operações são idempotentes quando repetidas no mesmo estado.
- `ICashbackRepository`, `ICashbackService`, `CashbackService`, DTO de resposta, mapper manual, exceções de não encontrado e duplicidade, e consultas por identificador, pagamento, indicador e coleção completa.
- A Application impede geração duplicada por `PagamentoVistoriaId` e propaga `CancellationToken` em todos os acessos a repository.
- Testes Domain/Application cobrem cálculo, arredondamento, snapshots, transições, pagamento não elegível, rastreabilidade, beneficiário, duplicidade e contrato de entrada mínima.

### Decisões

- O beneficiário é exclusivamente `Indicacao.UsuarioIndicadorId`; o chamador informa apenas `PagamentoVistoriaId` para geração e não controla valores, percentual, status, indicação ou beneficiário.
- `Disponivel` significa aprovação administrativa para pagamento futuro, não confirmação de Pix. `Pago` permanece reservado ao futuro fluxo comprovado por `PagamentoPix`.
- Um pagamento gera no máximo um cashback na Application. A futura Infrastructure deverá reforçar definitivamente essa regra com `UNIQUE(pagamento_vistoria_id)`.

### Pendente

- Não há `CashbackMySqlRepository`, migration/tabela de cashback, registro de DI, API, controller, PagamentoPix, Pix, Efí, provider, webhook, OAuth ou mTLS.

## Cardinalidade Indicação ↔ Vistoria — Rastreabilidade Financeira

**Data:** 2026-08-21

### Implementado

- A fonte de verdade do vínculo continua sendo `Indicacao.VistoriaId`; `Vistoria` não recebeu `IndicacaoId` e não há duplicação do relacionamento.
- `IIndicacaoRepository` e `IndicacaoMySqlRepository` passaram a oferecer `ObterPorVistoriaIdAsync`, com SQL parametrizado e retorno singular.
- Migration `006_add_unicidade_vistoria_indicacoes.sql` formaliza `UNIQUE(vistoria_id)`: múltiplas indicações sem vistoria permanecem válidas, mas uma vistoria não pode ser vinculada a duas indicações.
- A violação concorrente exclusiva de `uq_indicacoes_vistoria_id` é traduzida em `VistoriaJaVinculadaOutraIndicacaoException`; outras violações MySQL não são mascaradas.
- Testes de Application e de integração MySQL condicional cobrem propagação do erro controlado, consulta reversa, ausência de vínculo, unicidade e múltiplos valores `NULL`.

### Decisões

- O caminho financeiro futuro passa a ser `PagamentoVistoria.VistoriaId → Indicacao → UsuarioIndicadorId`, preparando a rastreabilidade necessária para Cashback sem implementar esse módulo.
- Não foi criada FK de `indicacoes.vistoria_id` para `vistorias.id`: o schema histórico pode conter referências órfãs e não houve auditoria/saneamento de dados autorizada. A Application já valida a existência da vistoria antes do vínculo; uma futura FK só poderá ser adicionada após validação dos dados existentes.

### Pendente

- Cashback, PagamentoPix, API de Cashback, provedores financeiros e qualquer automação de pagamento continuam fora do escopo.

## Pagamento de Vistoria — Domain e Application

**Data:** 2026-08-20

### Implementado

- Entidade `PagamentoVistoria` como registro do pagamento recebido do cliente pela A2 para uma vistoria, com `VistoriaId`, `Valor`, `Status`, `PagoEm` e timestamps herdados de `BaseEntity`.
- Ciclo de estado restrito a `Pendente`, `Confirmado` e `Cancelado`; a confirmação registra `PagoEm` em UTC e confirmação/cancelamento repetidos no mesmo estado são idempotentes.
- Valor decimal normalizado para duas casas com `MidpointRounding.AwayFromZero` e rejeição de valor não positivo após a normalização.
- Contrato `IPagamentoVistoriaRepository`, DTOs de criação e resposta, mapper manual, `IPagamentoVistoriaService`, `PagamentoVistoriaService` e `PagamentoVistoriaNaoEncontradoException`.
- O service valida a existência da vistoria e impede a criação de mais de um pagamento para a mesma vistoria pelo contrato de repository.
- Testes de Domain e Application para invariantes, transições, idempotência, duplicidade, exceções, persistência e propagação de `CancellationToken`.
- Reidratação controlada de `PagamentoVistoria`, preservando `Id`, `VistoriaId`, `Valor`, `Status`, `PagoEm`, `CreatedAt` e `UpdatedAt` sem executar transições de domínio.
- Migration `005_create_pagamentos_vistoria.sql`, repository MySQL, registro em `AddInfrastructure` e testes de integração com banco temporário.

### Decisões

- `PagamentoVistoria.Valor` registra o valor esperado para o pagamento. Enquanto o status for `Pendente`, ele não constitui `ValorTotalPago` confirmado; somente `Confirmado` o torna fonte financeira válida para o futuro cashback. Um pagamento `Cancelado` nunca fornece valor elegível. Quando o módulo existir, o cashback pertencerá ao usuário indicador e será calculado como `ValorTotalPago * 0.20m`.
- Na primeira versão há apenas um pagamento por vistoria. A Application faz a prevenção e o MySQL aplica a garantia definitiva por `UNIQUE(vistoria_id)`; a violação dessa constraint é traduzida especificamente para `PagamentoVistoriaDuplicadoException`.
- A tabela `pagamentos_vistoria` usa GUID textual, `DECIMAL(12,2)` para valor, enum como `INT`, `DATETIME(6)` e FK restritiva para `vistorias(id)`. Datas persistidas são reidratadas como UTC.
- `PagamentoPix` continua reservado para o futuro pagamento de saída da A2 ao usuário indicador e não foi criado nem alterado.

### Pendente

- A futura API administrativa deverá mapear `PagamentoVistoriaNaoEncontradoException` para `404 Not Found`.
- Recebimento real de pagamento, definição de preços, cálculo de cashback, fluxo de pagamento de cashback, Pix de saída, integrações com provedores e políticas de autorização.

## Consistência do fluxo legado de Indicações

**Data:** 2026-08-17

### Corrigido

- `IndicacaoService.CriarAsync` agora normaliza `CodigoIndicacaoUsado`, valida que ele pertence ao `UsuarioIndicadorId` informado e persiste exclusivamente o valor canônico.
- Usuário histórico sem código, administrador sem código e combinações entre identificador e código de usuários distintos são rejeitados como violação de regra de domínio.
- O fluxo administrativo `CriarPorCodigoAsync` e o endpoint `POST /api/indicacoes/por-codigo` permanecem inalterados.

## Integração de Código de Indicação na criação de Indicações

**Data:** 2026-08-17

### Implementado

- O caso de uso `CriarPorCodigoAsync` resolve o usuário indicador pelo código de indicação normalizado, consulta `IUsuarioRepository.ObterPorCodigoIndicacaoAsync` e cria a indicação com o `UsuarioIndicadorId` resolvido.
- O novo contrato `CreateIndicacaoPorCodigoDto` aceita exclusivamente `CodigoIndicacao`, `NomeIndicada` e `TelefoneIndicada`; não recebe identificador do indicador, status, vistoria ou campos internos.
- A criação por código usa o valor canônico como `Indicacao.CodigoIndicacaoUsado`, que continua sendo o retrato histórico da indicação.
- Código inexistente gera `CodigoIndicacaoNaoEncontradoException` e é representado pela API como `404 Not Found`. Código em formato inválido preserva o mapeamento atual de `DomainException` para `422 Unprocessable Entity`.
- `POST /api/indicacoes/por-codigo` é uma operação administrativa, protegida pela policy `Administrador`, e retorna `201 Created` com `CreatedAtAction` quando concluída.
- `POST /api/indicacoes` permanece inalterado para preservar o fluxo legado, no qual o usuário comum cria a indicação para o próprio identificador autenticado.
- A correção do nome de ação de `ObterPorIdAsync` garante a geração de `Location` válida nos dois fluxos de criação.
- Testes de Application, API e integração MySQL condicional cobrem normalização, resolução do indicador, snapshot, 401, 403, 404, 422, `201 Created`, `CancellationToken` e persistência real quando o ambiente MySQL está habilitado.

### Pendente

- Não existe endpoint público de consulta de código de indicação.
- O backfill de usuários históricos sem código permanece pendente antes de qualquer mudança para `NOT NULL`.

## Código de Indicação

**Data:** 2026-08-17

### Implementado

- `CodigoIndicacao` passou a pertencer diretamente a `Usuario`; não foi criada uma entidade, endpoint ou fluxo público de consulta específico.
- Usuários do tipo `Usuario` recebem, no caso de uso de criação, um código único, permanente e normalizado no formato de oito caracteres alfanuméricos em maiúsculo. Administradores permanecem sem código.
- `ICodigoIndicacaoGenerator` é implementado na Infrastructure com `RandomNumberGenerator`; a Application consulta colisões pelo repositório e limita a geração a cinco tentativas.
- `IUsuarioRepository` voltou a oferecer `ObterPorCodigoIndicacaoAsync`; `UsuarioMySqlRepository` persiste, materializa e consulta o campo com SQL parametrizado.
- O script incremental `database/004_add_codigo_indicacao_usuarios.sql` adiciona `codigo_indicacao` nullable e a restrição `UNIQUE`. A coluna nullable preserva a leitura de dados históricos enquanto um backfill controlado não for definido.
- Foram adicionados testes de domínio, aplicação, gerador, DI, reidratação e integração MySQL condicional para formato, normalização, colisões, unicidade, persistência e ausência de código para administrador.

### Correções posteriores

- A criação normal de `Usuario` exige `CodigoIndicacao` válido. A exceção que aceita `null` é exclusiva de `Usuario.Reidratar`, temporariamente, para dados históricos anteriores à migration 004.
- A unicidade permanece garantida definitivamente pelo MySQL. Caso uma inserção concorrente viole exclusivamente `uq_usuarios_codigo_indicacao`, a Infrastructure traduz o erro para `CodigoIndicacaoDuplicadoException` e a Application gera novo código, até o limite total de cinco tentativas.
- Conflito de e-mail não é traduzido como colisão de código e não aciona retry. O hash da senha é calculado uma única vez antes das tentativas.

### Pendente

- Backfill controlado dos usuários históricos sem código ou recriação explícita do banco de desenvolvimento, antes de uma futura mudança para `NOT NULL`.
- A entrada de código no fluxo administrativo de criação de Indicação foi implementada posteriormente; uma área de perfil/dashboard e qualquer endpoint público de consulta continuam fora de escopo.

## Autorização por Roles e Ownership

**Data:** 2026-08-12

### Implementado

- A autorizacao exige `sub` presente, conversivel em `Guid` e diferente de `Guid.Empty` para qualquer acesso, inclusive administrativo. A role `Administrador` sem identidade valida retorna `403 Forbidden`.

- Os testes reais MySQL revelaram que o MySqlConnector pode materializar colunas GUID textuais como `Guid`. A Infrastructure passou a aceitar com validacao tanto `Guid` quanto string GUID valida, mantendo persistencia textual e sem alterar schema.

- Suite de integracao MySQL no projeto `Infrastructure.Tests`, cobrindo `UsuarioMySqlRepository`, `IndicacaoMySqlRepository` e `VistoriaMySqlRepository` contra banco real.
- A fixture cria por execucao o database `indicaa2_test_<guid>`, aplica os scripts reais na ordem `002_create_usuarios.sql`, `003_create_vistorias.sql` e `001_create_indicacoes.sql`, limpa dados entre testes e remove o database ao final.
- A configuracao obrigatoria e `INDICA2_TEST_MYSQL_CONNECTION`: uma conexao administrativa sem `Database`. A fixture valida o prefixo seguro antes de qualquer limpeza ou remocao, portanto nao usa automaticamente banco de desenvolvimento ou producao.
- A cobertura inclui insert, select, update, filtros, reidratacao, `email` UNIQUE, FK de `vistorias.usuario_id`, `DECIMAL(10,2)` de `AreaM2`, timestamps UTC e `DataAgendada` preservada como valor de negocio. O schema atual de `indicacoes` nao declara FKs e os testes nao assumem integridade inexistente.
- A orientação ativa de execução está em [Execução Controlada de Integrações MySQL](#execução-controlada-de-integrações-mysql--pr-31): use a categoria `MySqlIntegration`, a suíte rápida sem MySQL e o script com preflight único. Sem a variável, integrações não são executadas nem contabilizadas como aprovadas.

- `IndicacoesController` e `VistoriasController` exigem autenticação Bearer; `POST /api/auth/login` permanece público.
- `ICurrentUser` interpreta exclusivamente `sub` como `Guid` do usuário atual e `role` como papel. Claims ausentes ou inválidas não concedem acesso.
- A policy centralizada `Administrador` protege as consultas e comandos operacionais globais.
- Handlers sem I/O aplicam ownership por `Indicacao.UsuarioIndicadorId` e `Vistoria.UsuarioId`, mitigando IDOR.
- Usuário comum cria indicação apenas para si, consulta/cancela suas indicações e consulta suas vistorias. Administrador possui o acesso operacional global definido.
- O OpenAPI aplica Bearer somente às operações protegidas; login não recebe requisito de segurança.
- Testes unitários de handlers, testes de controllers e smoke tests HTTP cobrem 401, 403, roles, ownership e OpenAPI.

### Semântica HTTP

- `401 Unauthorized`: token ausente, inválido ou expirado.
- `403 Forbidden`: usuário autenticado sem permissão para a operação ou recurso.

### Pendente

- Confirmação de e-mail, refresh token, estratégia de exclusão/inativação, preços, cashback, Pix e pagamentos.

## Autenticação JWT

**Data:** 2026-08-11

### Implementado

- `BCryptPasswordHasher` como implementação concreta de `IPasswordHasher`.
- Busca normalizada de usuário por e-mail, `AuthService` e endpoint público `POST /api/auth/login`.
- JWT Bearer configurado externamente por `Jwt:Issuer`, `Jwt:Audience`, `Jwt:Key` e `Jwt:ExpirationMinutes`, com HMAC-SHA256 e claims `sub`, `email`, `name` e `role`.
- OpenAPI nativo registra o esquema `Bearer` (`http`, `bearer`, `JWT`) e os requisitos por operação protegida.
- Login atualiza `UltimoLogin` apenas após credenciais válidas e persiste o usuário.
- Credenciais inválidas retornam 401 sem revelar existência do e-mail; usuário inativo ou bloqueado retorna 403.

### Decisões registradas

- `EmailConfirmado` não bloqueia login enquanto o fluxo de confirmação de e-mail não existir.
- Chaves JWT, senhas e tokens não são versionados; devem ser fornecidos por variáveis de ambiente ou user-secrets.
- Refresh token permanece fora deste escopo.

## API HTTP de Vistorias e integração com Indicações

**Data:** 2026-08-11

### Implementado

- `VistoriasController` com criação, consultas, consulta por usuário, realização, conclusão e cancelamento, sempre delegando à `IVistoriaService`.
- Registro scoped de `IVistoriaService` e `VistoriaService` na composition root; repositories continuam registrados exclusivamente por `AddInfrastructure`.
- `IndicacaoService` passou a consultar `IVistoriaRepository` para validar a existência de `VistoriaId`, a correspondência entre `Vistoria.UsuarioId` e `Indicacao.UsuarioIndicadoId` e o status `Concluida` antes de concluir uma indicação.
- `GlobalExceptionHandler` mapeia `VistoriaNaoEncontradaException` e `UsuarioNaoEncontradoException` para 404, preservando 422 para `DomainException` e 400 para `ArgumentException`.
- Exemplos HTTP e testes diretos de controller, DI, exceções e integração de Application atualizados.

### Decisões registradas

- Não há sincronização automática entre `VistoriaService.ConcluirAsync` e `IndicacaoService`; a indicação só muda mediante seu caso de uso explícito.
- A validação do vínculo é feita na Application; não foram criadas FKs, triggers, cascades ou alterações de schema entre `indicacoes` e `vistorias`.

### Pendente

- Testes reais de integração contra MySQL.
- Preços, tabela comercial, cashback, Pix, pagamentos, código de indicação e estratégia de exclusão/inativação de usuários.

## Infrastructure — Persistência MySQL de Vistorias

**Data:** 2026-08-11

### Implementado

- Reidratação interna e controlada de `Vistoria`, preservando o estado persistido sem reproduzir transições de domínio.
- Script incremental `database/003_create_vistorias.sql` para MySQL 8, limitado aos campos atuais da entidade e com FK restritiva para `usuarios(id)`.
- `VistoriaMySqlRepository` com MySqlConnector, SQL parametrizado, colunas explícitas e persistência dos enums `PacoteVistoria` e `StatusVistoria` como `INT`.
- Registro scoped de `IVistoriaRepository` em `AddInfrastructure`.
- `AtualizarAsync` restrito a `status` e `updated_at`; não há operação de `DELETE`.
- Testes sem MySQL externo para reidratação e resolução do repository pelo container de DI.

### Decisões registradas

- `area_m2` é persistida como `DECIMAL(10,2)`.
- `created_at` e `updated_at` são materializados como UTC. `DataAgendada` é data/hora de negócio e é preservada como lida, sem conversão arbitrária de timezone.
- A reidratação rejeita IDs, enums, datas e valores estruturais inválidos, mas permite reconstituir diretamente os status válidos `Realizada`, `Concluida` e `Cancelada`.

### Pendente

- Testes reais de integração contra MySQL.
- JWT, autenticação, preços, cashback, Pix e pagamentos.

## Módulo de Vistorias — Domain e Application

**Data:** 2026-08-11

### Implementado

- Entidade `Vistoria`, pertencente obrigatoriamente ao `Usuario` que contratou o serviço por meio de `UsuarioId`.
- Dados iniciais: `TipoPlanta` textual, `AreaM2`, `PacoteVistoria` e `DataAgendada`; nenhum valor ou regra financeira é calculado pelo módulo.
- `StatusVistoria` com ciclo mínimo: `Agendada`, `Realizada`, `Concluida` e `Cancelada`.
- Transições: Agendada → Realizada, Agendada → Cancelada e Realizada → Concluida. Os estados finais não aceitam novas transições incompatíveis.
- Idempotência para repetições de marcar realizada, concluir e cancelar quando a vistoria já está no respectivo estado.
- `IVistoriaRepository`, DTOs específicos, mapper manual, `IVistoriaService`, `VistoriaService` e `VistoriaNaoEncontradaException`.
- Validação da existência do usuário contratante antes da criação e testes de Domain/Application.

### Decisões registradas

- `TipoPlanta` permanece texto até que a tabela comercial e suas categorias sejam formalizadas.
- A futura integração com Indicações deverá validar a correspondência entre `Vistoria.UsuarioId` e `Indicacao.UsuarioIndicadoId`, mas não foi implementada nesta etapa.
- `IUsuarioRepository.ExistePorIdAsync` não recebe `CancellationToken`; a limitação foi preservada para não ampliar o contrato nesta tarefa.

### Pendente

- Preços, tabela comercial, pagamentos, cashback, Pix, JWT e autenticação.

## API HTTP — Módulo de Indicações

**Data:** 2026-08-11

### Implementado

- Composition root da API com Controllers, OpenAPI nativo, ProblemDetails, handler global de exceções, `AddInfrastructure` e `IIndicacaoService` scoped.
- `IndicacoesController` com criação, consultas, vínculos, conclusão de vistoria e cancelamento, delegando todos os casos de uso à Application.
- Respostas HTTP semânticas: 201 para criação, 200 para consultas, 204 para comandos concluídos, 400 para entradas inválidas, 404 para indicação não encontrada e 422 para violações de domínio.
- OpenAPI alinhado ao `net9.0` com `Microsoft.AspNetCore.OpenApi` 9.0.10; o endpoint de template `weatherforecast` foi removido.
- Projeto `API.Tests` com cobertura dos endpoints, CancellationToken, ProblemDetails e resolução de DI sem MySQL externo.
- Exemplos fictícios de chamadas HTTP em `src/API/API.http`.

### Configuração

- A API espera `ConnectionStrings:DefaultConnection` em variável de ambiente (`ConnectionStrings__DefaultConnection`) ou user-secrets.
- A connection string não é versionada e a inicialização não abre conexão com MySQL nem executa scripts de banco.

### Pendente

- Autenticação e autorização foram implementadas em etapas posteriores; este registro permanece como histórico.
- Testes de integração reais contra MySQL.
- Código de indicação, estratégia de exclusão/inativação de usuários, cashback, Pix e pagamentos.

## Infrastructure — Persistência MySQL de Usuários

**Data:** 2026-08-11

### Implementado

- `UsuarioMySqlRepository` com MySqlConnector, consultas parametrizadas e propagação de `CancellationToken` nos métodos cujo contrato o recebe.
- Script incremental `database/002_create_usuarios.sql`, limitado aos campos atuais da entidade `Usuario`, com unicidade de e-mail.
- Reidratação interna e validada de `Usuario`, preservando estado, enums, datas, hash de senha e informações de autenticação sem executar métodos de negócio.
- Registro scoped de `IUsuarioRepository` em `AddInfrastructure`.
- Testes unitários para reidratação e registro de Dependency Injection, sem conexão MySQL externa.
- Consolidação de `IUsuarioRepository` para as capacidades suportadas pelo domínio atual.

### Decisões registradas

- `ObterPorCodigoIndicacaoAsync` foi removido do contrato: o código de indicação pertence a módulo ainda pendente e não gerou coluna, query ou comportamento especulativo.
- `RemoverAsync` foi removido dos contratos de repository e service: a estratégia entre exclusão e inativação ainda não foi definida. Nenhum `DELETE` físico foi introduzido.

### Pendente

- API/controllers, JWT, Vistorias e validação real de `VistoriaId`.
- Testes de integração contra MySQL.
- Definição formal da estratégia de exclusão ou inativação de usuários.
- Código de indicação, cashback, Pix e pagamentos.

## Módulo de Indicações — Refatoração de Modelo

**Data:** 2026-08-05

- Consolidada a representação de pessoas cadastradas na entidade `Usuario`.
- A entidade `Cliente` não faz parte do estado atual do projeto.
- A pessoa indicada sem cadastro permanece representada em `Indicacao` por nome, telefone e código de indicação utilizado.
- `Indicacao` possui vínculo opcional futuro por `UsuarioIndicadoId`.
- `StatusIndicacao` passou a representar apenas o ciclo da indicação.
- Cashback e dados Pix permanecem pendentes de módulo próprio.

## Módulo de Indicações — Domain e Application

**Data:** 2026-08-05

### Implementado

- Contrato `IIndicacaoRepository` no Domain, sem implementação concreta.
- DTOs específicos para criação, consulta, vínculo de usuário indicado e vínculo de vistoria.
- `IIndicacaoService`, `IndicacaoMapper` manual e `IndicacaoService`.
- Caso de uso para criar, consultar, vincular usuário indicado, vincular vistoria, concluir vistoria e cancelar indicação.
- Exceção `IndicacaoNaoEncontradaException` para buscas sem resultado.
- Validação de autoindicação no service e na entidade `Indicacao`.

### Pendente

- Repository concreto, MySQL, registro de Dependency Injection, API e controller foram implementados em etapas posteriores; este registro permanece como histórico de 2026-08-05.
- Validação da existência real da vistoria na futura integração com o módulo de Vistorias.
- Cashback, Pix, pagamentos e o módulo próprio de código de indicação.

## Testes automatizados do módulo de Indicações

**Data:** 2026-08-07

### Implementado

- Projetos `Domain.Tests` e `Application.Tests` integrados à solução.
- Testes xUnit para construção, vínculos, transições de status, cancelamento e idempotência de `Indicacao`.
- Testes xUnit com Moq para os casos de uso de `IndicacaoService`, incluindo consultas, persistência, exceções e `CancellationToken`.
- Correção técnica: a invariável de autoindicação passou a ser validada somente pela entidade; o service apenas orquestra o caso de uso.

### Pendente

- Repository concreto, MySQL, Dependency Injection, API/controllers e validação real de `VistoriaId`.
- Módulos de Vistorias, cashback, Pix, pagamentos e código de indicação.
- `docs/Readme.md` e `docs/Arquitetura.md` não foram atualizados nesta tarefa, pois possuem extensão Markdown com conteúdo Word binário interno; os arquivos foram preservados sem conversão ou substituição.

## Infrastructure — Persistência MySQL de Indicações

**Data:** 2026-08-10

### Implementado

- `MySqlConnector` como acesso direto ao MySQL, sem Entity Framework Core ou Dapper.
- `MySqlConnectionFactory`, que recebe a connection string por injeção e cria conexões isoladas sob demanda.
- `IndicacaoMySqlRepository`, com consultas parametrizadas, persistência, atualização e propagação de `CancellationToken`.
- Reidratação controlada de `Indicacao`, interna ao Domain e acessível apenas à Infrastructure e aos testes de Infrastructure.
- Script `database/001_create_indicacoes.sql`, compatível com MySQL 8 e sem colunas financeiras.
- Extensão `AddInfrastructure`, que registra a factory e `IIndicacaoRepository` a partir de `ConnectionStrings:DefaultConnection`.
- Projeto `Infrastructure.Tests`, com testes sem servidor MySQL para a factory e a reidratação.

### Pendente

- A composition root/API foi implementada em etapa posterior; o valor real da connection string continua configurado externamente, sem credenciais versionadas.
- Testes de integração reais contra MySQL.
- Vistorias e validação real de `VistoriaId`.
- Cashback, Pix, pagamentos e módulo de código de indicação.


## Fechamento operacional do MVP

A migration 017 adiciona uma versão de credenciais, tokens de conta e a outbox de e-mail. Os JWTs carregam a versão e a role, conferidas contra o usuário ativo no banco a cada requisição autenticada. O reset e a troca autenticada alteram a senha com BCrypt e incrementam a versão na mesma transação.

O token bruto vive no link e no material AES-GCM da outbox até a entrega ou uma decisão terminal. O consumo usa o SHA-256, a finalidade, a validade e a identidade vinculada ao endereço de emissão. Solicitação e inclusão na outbox são atômicas. A entrega SMTP usa lease de cinco minutos e resultado condicionado ao executor, com envio fora da transação.

A seleção de e-mail copia as notificações elegíveis posteriores à migration sem interferir nas transações financeiras que as originaram. Os relatórios administrativos consultam valores persistidos e usam o mesmo filtro para paginação, totais e CSV. Consulte o [runbook](HomologacaoOperacional.md) para limites e planos de operação.

### Validação local

Restore e build .NET aprovados. As regressões direcionadas passaram em 656 casos e a suíte rápida em 872. As 270 integrações MySQL passaram em 22 classes, usando um container MySQL 8.0.46 local descartável. As migrations 001–017 foram aplicadas por journal no smoke e pela fixture nas integrações.

No frontend, lint, TypeScript, build e 111 testes passaram. A auditoria de produção retornou zero vulnerabilidades. A instalação completa reportou 13 alertas de desenvolvimento (11 moderados e 2 altos). O build registrou avisos preexistentes de comentários do Zod e um aviso de tamanho do bundle.

Os dois smokes Docker passaram. O normal confirmou backup e restauração. O de e-mail capturou três mensagens fictícias no Mailpit e verificou consumo único, revogação, relatório/CSV e ausência de repetição após reinício. Nenhuma chamada Efí, OAuth, Pix ou SMTP externo foi executada.


## Aceite operacional do MVP

Open reaproveita o Start em um perfil já preparado. Valida o Docker e as imagens locais, espera readiness e abre o navegador no Windows. Os atalhos chamam o script oficial. O dashboard usa um total agregado de usuários comuns para manter o checklist correto quando o banco contém apenas o administrador.

O React carrega rotas sob demanda, captura fragmentos de conta e pagamento antes de carregar a respectiva rota e apresenta falhas inesperadas com mensagem controlada. O aceite com Chromium verifica jornadas de autenticação e cadastro, cálculo da vistoria pelo backend, CSV, link público, navegação móvel, logout, autorização e persistência após reinício. O axe inspeciona os fluxos principais. A entrega preserva migrations 001–017 e a lógica financeira.

O chunk inicial medido na base era de 502,21 kB (155,30 kB gzip). Com o carregamento por rotas ficou em 425,68 kB (134,04 kB gzip), sem chunk JavaScript acima de 500 kB.

### Validação local do aceite

Restore e build .NET aprovados, com 691 testes direcionados, 872 testes na suíte rápida e 270 integrações MySQL em 22 classes. O frontend passou no lint, TypeScript, build e em 117 testes. A auditoria de produção retornou zero vulnerabilidades. A auditoria completa registrou 13 alertas apenas de desenvolvimento, com 11 moderados e 2 altos.

O Chromium passou pela jornada operacional, pela verificação em 360, 768 e 1280 px e pela conferência de persistência após reiniciar a API. O axe encontrou zero violações sérias ou críticas nas páginas verificadas. Foram usados dados fictícios, MySQL descartável e Mailpit interno.

Smoke e EmailSmoke passaram, incluindo backup e restauração e entrega fictícia no Mailpit. Open sem navegador confirmou readiness na porta 8443 com o volume persistente preservado. O descarte deixou zero containers, redes, volumes ou diretório privado do smoke.


## Experiência da cliente

A visão geral, o cartão de indicação, o resumo e as listas usam os contratos vigentes de Minha conta. O estado registrado de um cashback e o estado da ordem Pix aparecem juntos, com explicações independentes. O total pago inclui somente cashback com estado persistido Pago. O portal não deduz conversão, andamento de vistoria ou etapas intermediárias que o contrato da indicação não devolve.

Dados Pix abre um diálogo com campo de senha vazio e exige uma nova chave. A interface usa a máscara retornada pelo servidor. As telas públicas mantêm a captura e a remoção de fragmentos, e os formulários de autenticação mantêm mensagens controladas. Nenhum endpoint, enum financeiro, worker, migration ou dependência de produção foi alterado.

O Playwright cobre a jornada real com uma cliente fictícia, inclusive cópia do link, Dados Pix mascarados, recarga, reinício da API, logout e invalidação de uma sessão anterior por troca de senha. Cenários de erro, nomes longos e vários estados de cashback têm fixtures visuais separadas, sem transações financeiras.

### Bundle e validação

O maior chunk continua sendo o JavaScript inicial. Ele passou de 425,68 kB para 426,24 kB (gzip de 134,04 para 134,18 kB). O chunk JavaScript de `/minha-conta` passou de 3,25 kB para 12,55 kB (gzip de 1,23 para 4,07 kB). O CSS do portal carrega com a rota e tem 4,52 kB (1,40 kB gzip). O build não gerou source maps.

As regressões passaram em 290 testes .NET direcionados, 872 na suíte rápida e 270 integrações MySQL. O frontend passou no lint, TypeScript, build e em 124 testes. A auditoria de produção registrou zero vulnerabilidades. A instalação completa registrou 13 alertas de desenvolvimento (11 moderados e 2 altos).

Smoke, EmailSmoke e UiSmoke passaram. O navegador verificou os seis viewports e o reflow com zoom de 200%, sem violações axe sérias ou críticas nas páginas verificadas. O descarte deixou zero containers, redes, volumes ou diretório privado de teste e preservou o perfil persistente. As integrações Efí, OAuth, Pix e SMTP externo não foram chamadas.


## Identidade visual oficial da A2

O frontend usa um componente tipado para usar a composição horizontal, vertical ou símbolo. O contraste vem da variante oficial fornecida para cada fundo. O painel administrativo mantém “Administração” em texto separado e alterna a composição por CSS nativo nas telas estreitas. O portal usa a variante horizontal clara. Login, indicação pública, pagamento, recuperação, redefinição e confirmação usam a horizontal escura. O cabeçalho da indicação também permanece no estado em que o protocolo é exibido.

Os PNGs originais recebidos medem 2397 × 1330 px e foram preservados byte a byte. As cópias Web removem apenas margem transparente excedente, conservam respiro e usam dimensões proporcionais. As variantes horizontais oferecem 384 px e 768 px conforme a densidade. O símbolo oficial origina os favicons locais. A versão vertical clara fica disponível para uso futuro, e `Logo com Trinca.jpeg` fica fora da aplicação por conter fundo e decoração incorporados.

O JavaScript inicial passou de 426,28 para 427,09 kB (gzip de 134,18 para 134,55 kB). O CSS inicial passou de 9,90 para 9,04 kB (gzip de 3,00 para 2,84 kB). Os PNGs são arquivos separados. O navegador carrega apenas a variante selecionada, e os originais não entram em `dist`.

Restore e build .NET passaram, com 872 testes rápidos aprovados. O frontend passou em lint, TypeScript, build e 127 testes. A auditoria de produção retornou zero vulnerabilidades. Smoke e UiSmoke passaram, com favicon local verificado também no Vite de desenvolvimento. O Chromium validou os oito viewports do login, teclado, zoom de 200% e zero violações axe sérias ou críticas nas telas verificadas. O descarte deixou zero recursos temporários. A CSP continua bloqueando a sondagem opcional de JIT do Zod, e o aceite identifica esse diagnóstico conhecido separadamente.

## Notificações contextualizadas e campos padronizados

A lista anterior renderizava um rótulo por tipo apesar de cada evento guardar uma referência. A leitura agora projeta contexto opcional em uma única consulta parametrizada, com junções externas e limite de 100 notificações. O escopo do destinatário restringe a seleção e as relações projetadas. A ausência do registro relacionado mantém a notificação visível com a descrição controlada do evento. Nenhuma mensagem ou PII adicional é gravada. A migration 016, a deduplicação, a entrega, a atomicidade e o estado de leitura existente são reaproveitados.

| Tipo | Gatilho e destinatários | Título e descrição | Contexto e destino |
| --- | --- | --- | --- |
| 0 | Criação para proprietária ou vínculo para indicadora | Vistoria cadastrada ou Vistoria vinculada | Agendamento atual quando autorizado. Indicadora vê primeiro nome da sua indicada e pode abrir Minhas indicações. Sem referência, Atualização de vistoria. |
| 1 | Confirmação do pagamento da vistoria para proprietária e indicadora | Pagamento confirmado | Agendamento atual da vistoria própria ou da indicação autorizada. Primeiro nome e acesso às indicações para indicadora. |
| 2 | Falta de Dados Pix na preparação para beneficiária e administração | Dados Pix necessários | Primeiro nome quando a relação está disponível. Cliente abre seus Dados Pix e administração abre Cashbacks. |
| 3 | Disponibilização de cashback para indicadora | Cashback disponível | Primeiro nome da indicação própria e acesso aos cashbacks pessoais. |
| 4 | Liquidação confirmada para indicadora, indicada e administração | Cashback pago | Primeiro nome somente para indicadora e administração. Indicada recebe o evento sem dados de terceiros. Atalho aos cashbacks somente quando pertinente. |
| 5 | Falha financeira para administração | Falha financeira | Primeiro nome quando disponível e acesso aos cashbacks administrativos. |
| 6 | Bloqueio ou divergência de cobrança para administração | Cobrança Pix em revisão | Contexto atual da vistoria e indicação, quando disponível, e acesso às cobranças administrativas. |
| Desconhecido | Tipo legado ou ainda não reconhecido | Notificação | Detalhes indisponíveis e sem atalho. |

A conclusão não gera um tipo autônomo. A disponibilização de cashback e a confirmação de pagamento têm seus próprios gatilhos e textos. O agendamento atual é horário civil da vistoria, não um snapshot do evento. A lista mostra a contagem exibida e a contagem integral, e Marcar todas inclui notificações fora da lista.

Telefone nacional usa máscara de 10 ou 11 dígitos com DDD. O contrato envia somente dígitos e preserva o prefixo 55 quando fornecido. Países diferentes de +55 e números incompletos são rejeitados. A API usa a mesma regra estrutural em usuário e indicação. Dados Pix continuam com validação própria. Novos e-mails têm validação de formato e limite de 254 caracteres. O frontend remove espaços externos e preserva o sinal + e a capitalização, e a normalização de identidade continua no backend. Em edição, o valor antigo inalterado é reenviado como veio da API.

A vistoria usa `datetime-local` e envia o valor ISO civil sem fuso. Filtros usam datas ISO de calendário e preservam a semântica UTC do relatório. Datas de auditoria representam instantes e são exibidas no fuso local do navegador. A interface formata datas e horários em português.

Restore e build .NET aprovados. A suíte rápida passou em 880 testes e os filtros direcionados passaram em 373. O script oficial com preflight passou em 271 testes no MySQL descartável. Lint, build e 149 testes frontend passaram. A auditoria de produção retornou zero vulnerabilidades. Os testes direcionados de datas passaram em America/Sao_Paulo e Asia/Tokyo.

Smoke, UiSmoke e EmailSmoke passaram. A jornada no Chromium mostrou o vínculo e o agendamento às 19:00, confirmou a persistência da leitura e não encontrou violações axe sérias ou críticas nas telas verificadas. O descarte deixou zero containers, redes e volumes do projeto de smoke. Não houve chamada real a Efí, OAuth, Pix ou SMTP externo.

## Prefixo fixo nos campos de telefone

O formulário Novo usuário abre com valor vazio e sem placeholder. A sequência de zeros aparece apenas quando fornecida como entrada, e permanece inválida. O componente mostra +55 fora do campo editável e associa a informação do país à descrição acessível. A máscara mantém o DDD 55 e reconhece código do país por formato e comprimento. Números excedentes e estrangeiros permanecem disponíveis para correção.

Novos contatos e alterações enviam 55 + DDD + número em dígitos. O campo opcional vazio envia null. A edição mantém contatos antigos que não foram alterados e sinaliza legados fora do formato. O backend conserva a validação independente e o suporte a números nacionais já aceitos. A validação de formato não verifica existência ou titularidade.

Validação local: lint, 161 testes frontend, build de produção, 163 testes .NET direcionados e 886 testes da suíte rápida aprovados. No Chromium, os campos foram verificados em 320, 390 e 1366 px e com zoom de 200%. O axe não registrou violações sérias ou críticas nas telas inspecionadas. O UiSmoke descartável passou e encerrou com zero containers, redes e volumes do projeto.

### Sincronização da marca responsiva no UiSmoke

No CI do PR #47, a linha 49 falhou em conferirMarca. Em Chromium, foi reproduzido que decode() pode confirmar a imagem vertical anterior enquanto a horizontal carrega após reduzir o viewport. A falha interrompeu a jornada antes da gravação de cliente-ui.json, portanto o teste de estados visuais falhou na leitura da linha 407. O aceite agora aguarda a variante esperada concluir o carregamento e mantém as verificações de decodificação, origem, caminho e largura. O diagnóstico sanitizado e a validação de telefone foram preservados.

Validação local: UiSmoke descartável passou nas fases da jornada e após reinício, com zero containers, redes e volumes descartáveis. Lint, build e 164 testes frontend passaram. O build .NET, os 50 testes direcionados e os 888 testes da suíte rápida passaram.

## Limpeza de CSS e documentação de e-mail

Removidos exclusivamente os seletores órfãos `.public-referral`, com preservação de `.portal` e `.opaque-protocol`. Os READMEs distinguem e-mails de conta, notificações internas e os eventos elegíveis da jornada encaminhados à outbox. Provedor e configuração SMTP externos e ativação em produção são pendências operacionais.

Lint, build e 127 testes frontend aprovados. O Chromium verificou as páginas públicas, o protocolo longo e o fallback isolado em 320 × 568 e 1366 × 768. O UiSmoke descartável aprovou a jornada, o portal, axe e a persistência após reinício, com zero containers, redes ou volumes descartáveis restantes.

## Mensagens operacionais orientativas

O store de conclusão já distinguia estado, vínculo, confirmação do pagamento, snapshot e divergências. O handler removia o motivo e o cliente HTTP traduzia apenas o status. A entrega adiciona códigos de negócio e orientação nos formulários administrativos, no portal e no envio público. As validações financeiras continuam transacionais. Consulte a [matriz e o contrato](ErrosOperacionais.md).

Validação local: restore e build .NET; 34 testes direcionados de API e preflight, 894 da suíte rápida e 272 integrações MySQL descartáveis aprovados. No frontend, npm ci, lint, TypeScript, 169 testes e build aprovados. A jornada MySQL confirma o bloqueio enquanto o pagamento está pendente, aplica um evento de recebimento fictício, conclui e verifica que a repetição não altera os registros. O cenário Chromium usa o sistema completo para verificar a orientação quando falta pagamento, com checagem a 320 px e zoom de 200%. A fotografia original e o histórico daquele registro não foram fornecidos.

Smoke, EmailSmoke com Mailpit interno e UiSmoke com axe e reinício aprovados. O aceite verificou o diálogo a 320 px e com zoom de 200% em viewport de 640 px. Zero containers, redes, volumes ou diretório privado descartável após a execução. Nenhuma chamada real a Efí, OAuth, Pix ou SMTP externo.

## Homologação descartável do pagamento de vistoria

O perfil de demonstração reutiliza os controllers, o snapshot persistido, a criptografia da cobrança, a inbox e o processamento transacional. Um alvo de imagem distinto compila o provider fictício e o comando do harness. O mesmo evento sintético é reutilizado para verificar a deduplicação. O conteúdo do QR é texto demonstrativo sem dados bancários. O aceite Chromium verifica o bloqueio prévio, a atualização automática, a conclusão e o cashback disponível, além da persistência após reiniciar a API. A imagem normal não contém o harness e o alvo de teste recusou a execução em Production, em container sem rede. Consulte o [runbook de pagamento da vistoria](HomologacaoPagamentoVistoria.md).

Validação local: restore e build .NET, 899 testes rápidos, 273 integrações MySQL descartáveis e 178 testes frontend aprovados, além de npm ci, lint, TypeScript e build. Smoke, EmailSmoke com Mailpit interno, UiSmoke e PixSmoke passaram, inclusive após reiniciar a API. O inventário final dos dois projetos registrou zero containers, redes, volumes ou diretórios privados descartáveis. Nenhum provedor externo real foi acionado.
