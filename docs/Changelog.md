# Changelog

## Correção do UiSmoke no PR #47

- O aceite Chromium aguarda a imagem da marca correspondente ao viewport antes de confirmar a decodificação.

## 2026-11-14 — Correção de segurança do Zod (PR #39)

- Zod declarado em ^4.6.6 e resolvido para 4.6.7 pelo npm. Auditoria de produção com zero vulnerabilidades.
- Lint, TypeScript, build e 106 testes frontend aprovados. A instalação completa registrou 13 alertas de desenvolvimento, build e teste (11 moderados e 2 altos).

## 2026-11-13 — Homologação operacional conteinerizada

- Origem HTTPS local única, imagem multi-stage, armazenamento MySQL persistente e comandos explícitos de migração e bootstrap.
- Sondas de saúde, backup e restauração descartável, smoke com limpeza por projeto e job Docker de CI.
- Suíte rápida com 854 testes, 554 direcionados, 263 integrações MySQL e 106 testes frontend aprovados localmente. O npm reportou 15 alertas nas dependências existentes (12 moderados e 3 altos).
- Smoke Docker aprovado, incluindo recuperação do MySQL, persistência, backup e restauração, com zero containers, redes e volumes descartáveis restantes.

## 2026-10-05 — Correção de destinatários e idempotência pública (PR #38)

- Vistoria notifica a proprietária na transação de criação/snapshot; vínculo notifica indicadora com referência comum da vistoria e unicidade por destinatário.
- Cashback pago notifica ambas as clientes e administração, com validação da proprietária, idempotência e rollback integral se uma notificação falhar.
- Chave/protocolo públicos persistidos por código normalizado em sessionStorage, sem PII; reload recupera protocolo ou reutiliza chave após resposta perdida. Nova indicação exige ação explícita e novo consentimento.
- Testes concorrentes/transacionais e remount ampliados: build 0 erros/4 warnings preexistentes; direcionados 423/423 (preflight 6/6 incluído); suíte rápida 838/838; frontend lint/build e 106/106 (51,92s) aprovados. Dois avisos preexistentes Zod/Rollup. Tentativa inicial de build bloqueada por leitura NuGet no sandbox, corrigida com acesso autorizado, não por alteração do projeto.
- MySQL oficial 255/255 em 20 classes, 0 falhos/ignorados, 39s/48,15s comando, exit 0; migrations 001–016 na fixture. Inventário 0 bancos antes/depois, nenhum novo remanescente ou antigo removido. `git diff --check` aprovado. Resultados anteriores são históricos; nenhuma migration/canal externo novo, zero Efí/OAuth/Pix real ou dados de produção.

## 2026-10-02 — Jornada automática de indicação, portal e notificações internas

- Entrega vertical sobre o merge aprovado do PR #37: captação pública com consentimento/idempotência, portal próprio, notificações duráveis e conclusão transacional. Migration 016 aditiva, sem alterar 001–015 ou inserir preços/tipos comerciais.
- Conclusão gera Cashback de 20%, aprova e prepara ordem pendente com Dados Pix atuais. Sem chave, mantém Disponivel e notifica; worker específico desabilitado por padrão prepara no próximo tick normal, sem provider e sem sobreposição. Liquidação existente atualiza também Indicacao.CashbackPago (enum 4) e notificações no mesmo commit.
- Captação devolve protocolo opaco, sem identidade pública. Portal usa apenas a identidade autenticada e DTOs mascarados; administração recebe alertas, origem/consentimento, links e indicadores separados. Ações HTTP manuais duplicadas deixam de ser endpoints; consultas preservadas.
- Prefixo de lock da indicação coordena conclusão, preparação e liquidação; atualização administrativa obsoleta não pode regredir indicação concluída/paga. Portal não aceita destinatário arbitrário; ausência de Dados Pix gera notificação, não envio.
- Validação final: build aprovado, última recompilação 0 erros/0 warnings (21,12s); quatro warnings preexistentes não foram corrigidos. Direcionados **370/370**, preflight **6/6** incluído; suíte rápida **838/838**, zero falhos/ignorados. Frontend ci/lint/build aprovados, **104/104** em 28,47s, dois avisos preexistentes Zod/Rollup; sem mudanças de dependências.
- MySQL real local descartável **251/251 em 20 classes**, zero falhos/ignorados; 25 novos casos, migrations **001–016**, 1min03s de testes/70,33s de comando, exit 0. Consulta de leitura: 0 bancos antes/depois, 0 novos remanescentes e 0 antigos removidos; nenhuma limpeza manual.
- Registros intermediários superados: backend 258 aprovados/3 falhos de expectativas HTTP/OpenAPI/Trait; frontend 40/46 e depois 103/104 por expectativa do título de login. MySQL 158/248 devido ao helper não persistir Realizada antes de Concluida, depois 247/248 por expectativa de agrupamento do dashboard. Causas corrigidas e casos afetados executados antes das suítes finais; asserções financeiras preservadas. Matriz completa em Implementacoes.md.
- Documentação operacional, API.http, README do frontend, README principal e .env.example atualizados. Zero Efí/OAuth/Pix real/dados de produção. WhatsApp/e-mail/SMS/push externo, revisão jurídica do consentimento e implantação continuam fora da entrega. CI será confirmado no PR draft após publicação; nenhum resultado de CI antecipado.

## 2026-09-30 — Ausência HTTP 400 e resolução atômica de cancelamento (PR #37)

- GET/PATCH cobrança reconhecem `cobranca_nao_encontrada`; GET recebimento reconhece `pix_nao_encontrado`. Decisão exclusivamente pelo campo `nome`, sem propagar mensagem; limites de corpo e 404 defensivo preservados.
- Remoção solicitada impede novo PUT em Preparada/Indeterminada. GET do mesmo txid com ausência autenticada conclui remoção e cancelamento atomicamente; PATCH continua usado para cobrança ativa. Ambiguidade não cancela nem cria nova identidade.
- Cobertura adicionada do adapter e seis integrações de recuperação, inbox, cancelamento idempotente e rollback. Inventário validado de 226 integrações/19 classes. Resultados abaixo são históricos.
- Build aprovado em 43,36s, 0 erros/4 warnings preexistentes; direcionados 165/165 (incluindo preflight 6/6); suíte rápida 791/791; frontend lint/build e 93/93 testes em 24,42s aprovados (dois avisos Zod/Rollup preservados).
- MySQL oficial executado uma vez: **226/226**, 0 falhos/ignorados, 26s de testes/32,9s do comando, exit 0; migrations 001–015 na fixture descartável. Inventário de leitura: 0 bancos antes/depois, 0 novos remanescentes, 0 antigos removidos. Nenhuma limpeza manual. Todos os comandos de validação com exit 0, `git diff --check` sem erros.
- Migration 015, criptografia e regras financeiras preservadas; nenhuma chamada Efí/OAuth/Pix real.

## 2026-09-30 — Correção dos bloqueios da revisão do PR #37

- Restaurado cancelamento sem cobrança quando recebimento está desabilitado, preservada proteção persistente para histórico Pix.
- Polling público retoma após falhas transitórias com backoff e Retry-After, sem apagar dados anteriores ou expor mensagens sensíveis.
- Respostas do provider classificadas; renovação OAuth limitada a uma vez após 401; bloqueios operacionais não são consultados a cada tick. Rejeição documentada da criação permite falha definitiva e reemissão explícita.
- Consulta e2e tipada; ausência temporária não vira divergência. Indicadores de cobranças e eventos divergentes separados.
- Validação: build aprovado (4 warnings preexistentes na primeira execução; recompilação final incremental 0 warnings/0 erros). Direcionados 197/198 inicialmente, único arranjo OAuth corrigido e aprovado isoladamente; preflight 6/6; suíte rápida final **760/760**, zero falhas/ignorados.
- Frontend: ci/lint/build aprovados, **93/93 testes em 20,20s**; dois avisos preexistentes Zod/Rollup. MySQL oficial **220/220 em 19 classes**, zero falhas/ignorados, 29s de testes/37,1s de comando, exit 0. Seis novas integrações incluídas no total. Migrations 001–015 validadas pela fixture; 0 bancos descartáveis antes/depois, 0 remanescentes novos e 0 bancos antigos removidos.
- Documentação operacional e matriz atualizadas. `git diff --check` sem erros. Sem alteração de migrations, leases, regra dos 20%, mTLS ou criptografia; zero Efí/OAuth/Pix real/dados de produção. Resultados anteriores abaixo são históricos, superados pelos resultados desta correção.

## 2026-09-29 — Recebimento Pix de vistoria validado integralmente

- Migration 015, cobrança idempotente com lease de cinco minutos, recuperação GET antes de PUT com mesmo txid, cancelamento/remoção coordenados e reemissão terminal. Inbox mTLS durável e consulta autenticada de e2e antes da confirmação atômica do pagamento; nenhuma confirmação manual. Criptografia independente AES-GCM e link público de hash/validade/rotação.
- Painel com cobrança, cliente/vistoria, link, auditoria e divergência; página pública mínima com QR local (`qrcode.react` 4.2.0), polling sem sobreposição e token removido do fragmento. Limite retorna 429/no-store/Retry-After, testado sem SQL/provider ou vazamento em logs. Worker separado, sequencial e desabilitado por padrão.
- Restore aprovado após permissão de leitura do NuGet.Config. Um erro incremental de compilação por Moq indevido foi corrigido com provider falso próprio; build final **0 erros/0 warnings**. Um warning preexistente de UsuarioService apareceu no build anterior, preservado. **258 direcionados**, incluindo seis preflight, e **744 rápidos**, todos aprovados, zero falhos/ignorados.
- **214/214 MySQL em 19 classes**, 29 novos casos, zero falhos/ignorados; 25s de testes/32s do comando, exit 0, execução oficial única. Migrations **001–015** aplicadas no banco descartável. Cinco bancos antigos preservados; zero novos restantes e zero antigos removidos, verificados por leitura. Nenhuma remoção manual.
- Frontend: npm ci/lint/build aprovados, **77/77 testes**, 21,18s, TZ America/Sao_Paulo. Dois avisos preexistentes Zod/Rollup e aviso informativo npm/esbuild. CI mantém backend/frontend/MySQL; corrigida contagem do prefixo no check de descarte. Resultados de CI serão confirmados após publicação draft.
- Matriz de cobertura, contratos, configuração e substituição justificada de testes manuais documentados em Implementacoes.md. Zero Efí/OAuth/Pix real, dados financeiros de produção, alteração dos 20% ou migration histórica. Sem Ready for review/merge.

Os registros abaixo são intermediários, superados pela validação final acima; contagens e pendências antigas permanecem apenas como histórico da implementação.

## 2026-09-29 — Validação incremental da consulta pública

- Cobertura ampliada de recuperação, concorrência e rollback; inventário atual de 214 integrações em 19 classes. MySQL agora configurado, mas execução desta ampliação ainda pendente. Listagem administrativa com relacionamento cliente/vistoria e link após geração completadas. CI corrige comprimento do prefixo na verificação de descarte, sem remover bancos históricos.

- Build incremental aprovado, sem erros ou warnings. Primeira execução dos cinco testes HTTP públicos: quatro aprovados e um falho; o limite de requisições rejeitava com o padrão HTTP 503. Configurado explicitamente HTTP 429, preservando o limite e a ausência de consulta adicional ao serviço. Teste afetado recompilado e aprovado isoladamente: 1/1, zero falhos/ignorados.
- Nenhuma execução MySQL, migration ou chamada Efí/OAuth/Pix real nesta etapa. Entrega completa ainda em implementação, sem publicação parcial.

## 2026-09-28 — Continuação local de recebimento (ainda não publicada)

- Preparação atômica de cobrança/auditoria/lease, coordenação de cancelamento, canonicalização temporal, confirmação verificada e divergência tardia reforçadas. Nenhuma mudança na fórmula de Cashback ou chamada real.
- Cobertura mTLS/webhook (15), worker determinístico (7) e página pública (8) aprovada nos direcionados. Suíte rápida intermediária com 710 aprovados; alterações posteriores ainda exigem validação final.
- Frontend completo: execução inicial 66/67, corrigida a sincronização do teste de dashboard; execução seguinte 67/67. Build corrigido para aceitar datas opcionais nulas; lint e build aprovados. Detalhes/limites e resultados intermediários preservados em Implementacoes.md.
- Inventário MySQL ampliado para 203 casos em 19 classes, pendentes de execução; migration 015 ainda não declarada validada. README, exemplos de configuração e HTTP atualizados para remover confirmação manual e explicar TLS/token público.
- Sem commit, push ou PR parcial; zero Efí/OAuth/Pix real e dados de produção.

## 2026-09-25 — Recebimento Pix de vistoria (em implementação)

- Iniciada a branch a partir do squash aprovado do PR #36. Escopo separado de envio de Cashback: cobrança idempotente, inbox mTLS, verificação financeira, link público e worker desabilitado por padrão.
- Contratos oficiais consultados; zero chamada Efí/OAuth/Pix real ou migration executada. Entrega ainda incompleta e não publicada.
- Validação incremental: build com 0 erros/1 warning preexistente e 49 testes direcionados aprovados, zero falhos/ignorados. Não representa a validação final; testes MySQL, HTTP/mTLS, worker e frontend ainda precisam ser completados. Detalhes e comandos em Implementacoes.md.
- Horário de evento alinhado à precisão MySQL, ordem de locks iniciada pelo pagamento, corpo HTTP limitado e falha de persistência do webhook mantida explícita. Essas alterações posteriores ao build continuam pendentes de validação.

## 2026-09-24 — Revisão financeira do PR #36 validada localmente

- Pagamento de vistoria deriva somente do snapshot histórico; DTO aceita apenas VistoriaId e rejeita valor manual. Legado sem snapshot falha fechado com resposta 409, sem regularização ou recálculo implícito.
- Migration 014 recebe identidade composta preço/tipo/versão, com FKs restritivas e legado nulo preservado. Nenhuma migration adicional.
- Formulário de pagamento exibe valor somente para conferência, bloqueia legado e preserva confirmação/cancelamento. Cobertura unitária/HTTP/MySQL/Web ampliada sem remover cenários válidos; matriz da revisão em Implementacoes.md.
- Build: sucesso, 0 erros/4 warnings preexistentes; tentativa inicial bloqueada por leitura de NuGet.Config no sandbox, resolvida com permissão de execução, sem alteração de código/configuração para contornar a falha. **392 direcionados** (incluindo 6 preflight) e **647 rápidos**, zero falhos/ignorados.
- **185/185 MySQL em 18 classes**, zero falhos/ignorados, 30 s de testes/39,0 s do comando, exit 0; execução oficial única, migrations 001–014 aplicadas no banco descartável. Cinco bancos antigos preservados e nenhum novo restante; nenhuma remoção manual. Oito novos casos de pagamento histórico, concorrência, cancelamento, legado e FK composta.
- Frontend: **59/59**, lint e build aprovados; 37,45 s de testes, TZ America/Sao_Paulo. Dois avisos preexistentes Rollup/Zod. `git diff --check` sem erros. Resultados anteriores abaixo são históricos e superados por esta validação da revisão.
- Nenhum pagamento existente, regra de Cashback ou fluxo Pix alterado; zero Efí/OAuth/Pix real e dados financeiros de produção. Recebimento Pix, webhook e regularização administrativa do legado continuam fora do escopo. PR permanece draft; CI do novo commit será confirmado no GitHub.

## 2026-09-23 — Precificação versionada e catálogo de plantas

- Decisão aprovada: catálogo administrável e preços versionados, sem tipos ou tarifas pré-cadastrados. Novas vistorias exigem catálogo ativo; registros legados mantêm o texto original, sem migração automática.
- A especificação é externa, fornecida pelo proprietário; não existe cópia em `sources/`. Requisitos e decisões vigentes registrados em Implementacoes.md, preservando documentos históricos binários.
- Migration 014, catálogo sem seeds, preços imutáveis versionados e snapshot atômico de vistoria implementados; backend é a autoridade e novos DTOs rejeitam texto livre/valor manual. Painel inclui Tipos de planta, Tabela de preços e prévia oficial no formulário.
- Validação intermediária: build 0 erros/4 warnings preexistentes; frontend 50 testes, lint e build aprovados; 101 direcionados corrigidos aprovados. Seleção inicial incorreta incluiu MySQL e encontrou falha TLS antes dos cenários; binário de preflight desatualizado foi recompilado. Resultados finais ainda pendentes, sem antecipar aprovação MySQL.

O registro intermediário acima é superado pela validação final desta entrega:

- **131 direcionados**, incluindo **6 preflight**, e **632 testes rápidos** aprovados, zero falhos/ignorados. Build completo com quatro warnings preexistentes e zero erros; último incremental zero warnings/erros.
- **177/177 MySQL em 17 classes**, 28 novas integrações, zero falhos/ignorados, 26 s de testes/35,0 s do comando, exit 0. Migrations 001–014 aplicadas no banco descartável. Os mesmos cinco bancos antigos antes/depois, nenhum novo restante e nenhuma remoção manual. Mesma conexão privada, sem alterar TLS ou permissões; execução autorizada fora da restrição do sandbox.
- Frontend final: lint e TypeScript/build aprovados, **53/53 testes** em America/Sao_Paulo (15,87 s). Preservação visual de quatro casas dos parâmetros, seis da base e duas do valor final. Avisos preexistentes Rollup/Zod e informativo de postinstall npm documentados.
- API administrativa de catálogo/preços/histórico/simulação/snapshot; payload antigo com texto livre ou valor manual é rejeitado. Frontend inclui os dois módulos, novo formulário calculado, estados vazios e dashboard agregado. Documentação técnica, matriz requisito/teste, API.http e READMEs acompanham a implementação.
- Sem seeds comerciais, backfill, recálculo legado, alterações nos 20%, Pix, leases, auditorias ou migrations anteriores. Nenhum provider/Efí/OAuth/Pix real ou dado de produção. CI do PR será consultado após publicar, sem antecipar resultado.

## 2026-09-22 — Correções de leitura e CI do PR #35

- Autenticação MySQL do container CI corrigida com AllowPublicKeyRetrieval, somente na conexão efêmera local; verificação de descarte usa a mesma configuração.
- Horário civil de vistoria preservado no envio e exibição, separado dos timestamps UTC. Testes em America/Sao_Paulo. TotalUsuarios rotulado Usuários cadastrados.
- Projeção administrativa Pix scoped de nove campos, sem entidade, ciphertext ou descriptografia. Repository completo preservado para consultas unitárias; listagem integral insegura retirada desse contrato.
- Queries frontend limitadas às dependências reais; erro de seletor limitado ao source do formulário e invalidação direcionada de cache.
- Testes de isolamento frontend, campos/ordenação, ciphertext inválido, ausência de mutação e DI sem protetor. **149 integrações em 16 classes**, preservando as 147 anteriores.
- Validação desta revisão: build completo aprovado, 0 erros, 4 warnings preexistentes; incremental após asserções, 0 erros/3 warnings preexistentes. **138 direcionados** (inclui **6 preflight**), **553 na suíte rápida**, **149/149 MySQL em 23 s**; todos com 0 falhos/ignorados, exit code 0. Cinco bancos antigos antes/depois, nenhum novo temporário restante e nenhuma remoção manual. Corrigido apenas o caminho de invocação do PowerShell antes de iniciar a suíte.
- Frontend: npm ci sem vulnerabilidades, lint aprovado, **30/30 testes em America/Sao_Paulo**, TypeScript/Vite aprovados; dois avisos Rollup/Zod preexistentes. Comandos, durações e aviso informativo npm registrados em Implementacoes.md. Resultados anteriores abaixo são históricos; CI será confirmado no HEAD publicado e no corpo do PR.
- Preservados JWT, worker desabilitado, finanças, leases, criptografia, migrations, visual e documentos históricos. Sem Efí/OAuth/Pix real.

## 2026-09-21 — Painel administrativo web MVP

- Entrega vertical em `feature/admin-web-mvp`, base `5594ea8`: APIs de usuários, Dados Pix mascarados, pagamentos de vistoria, listagem global Pix e dashboard administrativo.
- Serviços existentes scoped; usuário comum na criação, edição sem senha/role; ID rota/corpo consistente; ausência de Dados Pix 204 e usuário inexistente 404. Token propagado inclusive na consulta de usuário. Logs e ProblemDetails de Dados Pix sanitizados, com teste HTTP de não vazamento também nos logs do middleware.
- Dashboard Application/Infrastructure somente leitura, snapshot RepeatableRead, agregados DECIMAL, zeros e UTC do MySQL, sem chave/crypto/provider/lease. Lista Pix ordenada por `created_at DESC, id DESC` e DTO seguro.
- React/TS/Vite, Router, Query, RHF/Zod, CSS próprio e nove rotas; login administrativo, memória/sessionStorage, logout/401 limpa cache, 403 nega acesso. Fluxos CRUD/transições/selects integrados; Dados Pix sempre mascarados; nenhum disparo/retry Pix.
- Cinco novas integrações: inventário **147/16 classes**; 42 novos casos API e quatro Application. Preservados testes existentes; filtros OpenAPI ajustados ao respectivo módulo para não bloquear confirmação administrativa de pagamento de vistoria.
- Restore aprovado; build final 0 erros/0 warnings (17,78 s), primeiro build com quatro warnings de nulabilidade preexistentes. Direcionados **146 aprovados**, incluindo **6 preflight**; rápida **552 aprovados**, zero falhos/ignorados.
- MySQL real somente em banco descartável: **147/147 aprovados, 0 falhos, 0 ignorados, 21 s, exit code 0**, migrations existentes 001–013. Consulta posterior identificou cinco bancos antigos de 09/09 e 11/09; não foram removidos e não se afirma ausência global de resíduos. Nenhuma migration nova.
- Frontend: npm ci e auditoria sem vulnerabilidades; lint aprovado; **24 testes aprovados**; TypeScript e Vite build aprovados. Dois avisos Rollup sobre comentários PURE da dependência Zod, sem warning TypeScript. Tela de login revisada no navegador local, sem credenciais.
- Correções intermediárias de compilação/lint/teste e comandos exatos registrados em Implementacoes.md; resultados finais acima os superam. CI novo com .NET 9, Node LTS, MySQL 8 efêmero, permissões mínimas, cache, timeout e verificação de descarte. README Web e API.http atualizados.
- Zero Efí/OAuth/Pix real ou dados financeiros de produção. Preservados fórmulas, leases, worker desabilitado e documentos binários; sem deploy. Paginação, refresh token e operações Pix manuais continuam fora do escopo.

## 2026-09-17 — Rollback MySQL sem privilégio global — PR #34

- Execução intermediária real: 133/141 aprovados, 8 falhos, 0 ignorados; sete bloqueios na criação de triggers e uma expectativa antiga de lease expirado. Zero bancos descartáveis restantes.
- Triggers substituídas por callback interno/no-op em produção, com falha fictícia ou SQL na mesma conexão e transação. Preservados rollback real e snapshots; nenhuma permissão/configuração global alterada.
- Contratos de teste separados: lease válido aguarda; expirado recupera a mesma operação e confirma uma única liquidação. Inventário: **142 integrações, 15 classes**. Validação definitiva executada: **142 aprovadas, 0 falhas e 0 ignoradas**, duração de 19 s (comando completo em 26,04 s, exit code 0), com migrations aplicadas em banco descartável temporário e nenhum banco `indicaa2_test_*` restante. A execução anterior com triggers foi superada; nenhuma permissão ou configuração do servidor foi alterada.

## 2026-09-16 — Cobertura integral do worker — PR #34

- Seam interna de ticks conserva `PeriodicTimer` em produção; testes hospedados verificam primeiro tick, falha do seletor até o tick seguinte, ausência de sobreposição, cancelamento e logs com `exception = null`. Cancelamento na espera é encerrado normalmente; verificação do token antes de cada ID evita iniciar outro item após cancelamento.
- Seletor testado com registros financeiros fictícios, estados, leases válidos/expirados/parciais, relógio MySQL, ordenação, limites e snapshots brutos integrais sem mutação.
- `Pendente` com lease é incompatível, não estado normal: seleção não repara; processamento recusa aquisição com lease completo e denuncia lease parcial/simultâneo, sem provider.
- Migration 013: índice não único, ordem das colunas e schema/constraints/dados preservados. Retomada integrada usa serviços/stores reais, token novo e mesma tentativa/operação/referência; token antigo rejeitado, resultados confirmado/falha/não conclusivo e rollback financeiro com trigger fictícia.
- Dois ciclos concorrentes selecionam o mesmo candidato por barreira explícita, mas somente um chama provider falso e aplica Cashback; sem efeito financeiro real. Nenhum teste anterior removido.
- Inventário ampliado de 124/14 para **141 integrações em 15 classes**, confirmado por preflight e descoberta VSTest sem execução. Oito casos hospedados e 17 integrações adicionais; matriz com nomes exatos em `Implementacoes.md`. As integrações estão implementadas e compiladas, mas não executadas: conexão MySQL ausente, zero migrations, inclusive 013.
- Build completo: sucesso, zero erros, quatro warnings preexistentes em `Usuario`/`UsuarioService`, 49,97 s. Primeira tentativa bloqueada pelo sandbox ao ler NuGet.Config; nova execução com permissão passou. Nenhuma dependência/SDK alterada.
- Direcionados (worker hospedado, orquestrador, DI e preflight): **60 aprovados**, zero falhos/ignorados; inclui **6/6 preflight**. Suíte rápida: **506 aprovados**, zero falhos/ignorados (132 Domain + 177 Application + 109 API + 88 Infrastructure). Comandos exatos e durações registrados em `Implementacoes.md`; exit codes 0.
- `git diff --check` sem erros; zero Efí/OAuth/Pix real ou dados de produção. Pendência: executar as 141 integrações configuradas e revisar o PR draft; não há liberação para merge/produção.

## 2026-09-15 — Worker Controlado de Processamento de PagamentoPix — PR #34

### Adicionado

- Seletor MySQL somente leitura de IDs candidatos, com ordenação determinística, limite configurável e avaliação de lease pelo horário do MySQL.
- Migration `013_add_processamento_idx_pagamentos_pix.sql`, limitada ao índice `(status, updated_at, id)`, incluída no bootstrap da fixture MySQL.
- `BackgroundService` desabilitado por padrão, com escopo por ciclo, primeiro tick obrigatório, lote sequencial e deduplicado e logs sem dados sensíveis.

### Corrigido

- `EnvioPendenteRecuperacao` é tratado pelo orquestrador: a mesma auditoria de Envio com lease expirado é recuperada uma única vez, preservando tentativa e referência idempotente, sem delegar essa decisão ao worker.
- Falha do seletor de candidatos agora fica contida no ciclo do worker e somente permite nova tentativa no próximo tick; cancelamento do host encerra normalmente.
- Logs do worker não recebem exceções completas: registram apenas evento, tipo da exceção e identificador do Pagamento Pix. A entrada pública de ciclo também não executa quando o worker está desabilitado.
- A cobertura inicial MySQL do seletor e da migration 013 foi adicionada; o inventário estático passa a **124 integrações em 14 classes** e permanece pendente de execução configurada.

### Validação e limites

- Build: 0 erros e 0 warnings; testes direcionados: 28 aprovados; suíte rápida: 493 aprovados, 0 falhos e 0 ignorados.
- `INDICA2_TEST_MYSQL_CONNECTION` estava ausente: integrações MySQL de seletor, worker e migration 013 permanecem pendentes de execução real.
- Não houve Efí, OAuth, Pix real, worker habilitado em ambiente nem dados financeiros de produção.

## 2026-09-14 — Orquestração Unitária de Processamento de PagamentoPix — PR #33

### Adicionado

- `IPagamentoPixProcessamentoService`, `PagamentoPixProcessamentoService` e resultado provider-agnostic para avançar uma ordem somente por `PagamentoPixId`.
- Decisão explícita por estado: Envio único para `Pendente`, aplicação antes de uma única reconciliação para `Processando`, espera de política para `Falhou` e retorno idempotente para estados terminais.
- Registro scoped no composition root, sem endpoint HTTP, worker, fila, scheduler, polling, retry ou transação própria.
- Testes unitários de decisão, cancelamento, exceções, reavaliação concorrente e ausência de dados sensíveis; resolução de DI e integrações MySQL de composição para confirmação, falha confirmada, consulta, leases e concorrência.

### Corrigido após revisão independente

- Removido o claim legado `TentarIniciarProcessamentoAsync` de contratos e implementações: ele podia deixar `PagamentoPix.Processando` sem auditoria de Envio ou lease. `IPagamentoPixEnvioStore` é agora o único início autorizado de Envio.
- `NaoAdquirido` deixou de ser mapeado genericamente para `EnvioEmAndamento`: o orquestrador relê uma vez o estado e retorna terminal, aguardo de política, não aplicável, processamento seguro ou estado concorrente neutro conforme a persistência atual.
- O resultado de aplicação passou a transportar apenas `ResultadoOperacao` provider-agnostic, para diferenciar confirmação de `FalhaConfirmada` sem expor dados do provider.
- A composição MySQL passou a cobrir evidência conclusiva anterior, Consulta não conclusiva/conclusiva, lease de Consulta, leases de Envio e conclusão rápida sem segundo Envio.

### Limites e validação

- Cada execução provoca no máximo uma chamada externa: Envio ou Consulta, nunca ambas.
- O orquestrador não chama `IPixProvider`, não lê chave Pix e não altera diretamente Cashback, auditoria, leases ou snapshots.
- Build: sucesso, 0 erros e 1 warning preexistente de nulabilidade em `UsuarioService`; testes direcionados: 38 aprovados; preflight: 6 aprovados; suíte rápida: 490 aprovados — todos sem falhas ou ignorados.
- Inventário estático de **121 integrações MySQL em 13 classes**. A pendência local anterior, causada pela ausência de `INDICA2_TEST_MYSQL_CONNECTION`, foi superada pela execução manual definitiva do usuário: **121 aprovadas**, 0 falhas e 0 ignoradas; duração dos testes de **28,5 segundos** e execução completa concluída com sucesso em **31,6 segundos**. A composição do orquestrador com Envio, Reconciliação, aplicação financeira, leases, concorrência e idempotência foi validada.
- Nenhuma chamada Efí, OAuth ou Pix real foi executada.

## 2026-09-10 — Lease Persistente de Envio Pix — PR #32

### Adicionado

- Migration `012_add_envio_lease_pagamentos_pix.sql`, com `envio_lease_id` e `envio_lease_expira_em`; sem backfill, execução automática ou tabela genérica de locks.
- Lease de Envio de cinco minutos, medido por `UTC_TIMESTAMP(6)` do MySQL, com token opaco por aquisição.
- Preparação de Envio transacional: lock de PagamentoPix, token/expiração, mudança para `Processando`, incremento da tentativa e auditoria aberta antes do provider.
- Finalização condicionada por token, operação, pagamento, tentativa, referência e prazo: resultado, metadados e limpeza do lease ocorrem na mesma transação sem apagar metadados válidos com `null`/vazio.

### Alterado

- A Efí documenta `idEnvio` como idempotente; a recuperação de Envio expirado assume novo token e reutiliza a mesma operação, tentativa e `referencia_idempotente` persistida, sem criar segundo Envio.
- Reconciliação retorna `EnvioEmAndamento` para lease válido e `EnvioPendenteRecuperacao` para lease expirado com Envio aberto; nesses casos não limpa lease, não cria Consulta e não chama provider.
- Aplicação financeira bloqueia qualquer marcador de lease de Envio, inclusive expirado pendente de recuperação, retornando `RequerReconciliacao` sem mutar auditoria ou valores.
- Após resposta, exceção ou cancelamento do provider, a finalização usa `CancellationToken.None`; perda de autorização ou falha de persistência permanece explícita e não autoriza reenvio.
- No fluxo normal com lease de Envio, Envio e Consulta simultaneamente abertos no mesmo ciclo falham fechados e explicitamente; nenhum lease, auditoria, PagamentoPix ou Cashback é alterado durante a detecção. Envio legado sem lease é a exceção de compatibilidade tratada pela reconciliação.
- Envio aberto com resultado ou metadados já preenchidos é inconsistência auditável: não sobrescreve, não apaga e não libera lease. O update de finalização exige metadados persistidos nulos e não usa `COALESCE` inalcançável.
- A referência usada pelo adapter é documentada pela Efí no endpoint idempotente `PUT /v3/gn/pix/:idEnvio`; o IndicA2 a envia diretamente como segmento `idEnvio`.
- O teste unitário de retomada artificial foi substituído por integração MySQL com expiração controlada, token antigo rejeitado e provider falso idempotente; testes adicionais cobrem os estados de lease de Envio na reconciliação.
- O teste concorrente agora libera o executor bloqueado em `finally`, aplica timeout apenas como proteção e observa todas as tarefas iniciadas. Estados de auditoria inválidos usam snapshots SQL brutos; a expiração provocada durante a finalização precisa reverter também `envio_lease_expira_em`.
- Os dois stores validam leases parciais ou simultâneos sem limpeza/reparação silenciosa; a reconciliação não cria Consulta nem chama provider nesses estados.

### Validação

- Build: sucesso, 0 erros, 0 warnings.
- Seleção sem MySQL de Envio, reconciliação, contrato do provider e adapter Efí: 70 aprovados, 0 falhos, 0 ignorados (46 em `Application.Tests` e 24 em `Infrastructure.Tests`).
- Suíte rápida sem MySQL/Efí: 467 aprovados, 0 falhos, 0 ignorados.
- A cobertura MySQL foi ampliada para 121 casos em 13 classes, incluindo interleaving de recuperação do Envio, bloqueio da aplicação por lease de Envio, preservação de lease na reconciliação, rollback da finalização e auditoria adulterada. Na validação estática anterior, elas permaneciam pendentes; esse registro é superado pela validação definitiva abaixo.
- No processo estático anterior, `INDICA2_TEST_MYSQL_CONNECTION` estava ausente e as integrações não foram executadas nele. Não houve Efí real, OAuth real ou Pix real.

### Escopo

- Expiração não inicia novo Envio nem retry automático. Envio legado aberto sem lease não é reenviado: depois da interrupção dos executores anteriores à migration 012, somente a reconciliação pode tratá-lo por Consulta ou por evidência conclusiva persistida. Durante essa Consulta única, Envio legado e Consulta podem permanecer abertos intencionalmente; outra reconciliação respeita o lease da Consulta e a aplicação financeira permanece bloqueada.
- Worker, webhook, endpoint de disparo, produção e limpeza administrativa permanecem pendentes.
- PR #31 concluído por Squash and merge no commit `6c259642c0c95764ff1d73aa8640b6b946861ddf`.

### Corrigido após execução MySQL interrompida

- A execução intermediária interrompida com 16 erros revelou que a reconciliação rejeitava um Envio legado aberto antes de verificar Consulta ativa, lease expirado ou evidência conclusiva. O registro era bloqueado antes de chegar ao provider ou à recuperação transacional.
- A reconciliação agora resolve o Envio legado somente por Consulta: evidência conclusiva finaliza a mesma auditoria sem HTTP e preserva resultado, `identificador_provider` e `codigo`; sem evidência, uma Consulta ativa é respeitada e uma expirada é retomada com novo token, sem criar segunda Consulta. A simultaneidade intencional com essa Consulta aplica-se somente ao Envio legado sem lease, não ao fluxo normal com lease de Envio.
- O fluxo de Envio continua falhando fechado para Envio legado sem lease e não cria nova tentativa nem nova auditoria.
- As duas esperas concorrentes dos testes de reconciliação foram ajustadas para detectar término antecipado, limitar a espera a dez segundos, sempre liberar o provider e observar toda tarefa iniciada mesmo diante de falha de asserção. Foi adicionada cobertura MySQL do bloqueio de reenvio do Envio legado.
- Os 16 erros são um resultado intermediário, não uma aprovação. Nesta correção, build concluiu com 0 erros e 0 warnings; os testes unitários direcionados de Envio e Reconciliação tiveram 35 aprovados; o preflight MySQL teve 6 aprovados; e a suíte rápida teve 467 aprovados, 0 falhos e 0 ignorados. A validação controlada então pendente das 121 integrações MySQL e da migration 012 foi concluída posteriormente com aprovação total, conforme abaixo; não houve Efí, OAuth ou Pix real.

### Corrigido após seleção MySQL direcionada

- A seleção intermediária executou 41 testes MySQL: 38 aprovados, 3 falhos e 0 ignorados. O resultado não aprova a suíte completa.
- A antiga preparação de Envio duplicado não alcançava mais a inserção porque o store detecta a auditoria aberta antes do claim. O teste foi substituído por trigger `BEFORE INSERT` que falha depois do claim e comprova rollback integral, sem alterar a produção.
- Estados terminais válidos continuam no cenário não elegível. `PagamentoPix.Processando` sem Envio atual passou para cenário próprio de corrupção persistida, que falha fechada sem criar auditoria, incrementar tentativa ou adquirir lease.
- O snapshot de operações da reconciliação passou a representar `GROUP_CONCAT` vazio sem cast de `DBNull`; leases parciais ou simultâneos continuam preservados sem Consulta, provider ou reparação silenciosa.
- O inventário estático passou de 120 para **121 integrações MySQL em 13 classes**. A execução completa e a migration 012 então pendentes foram validadas posteriormente, conforme a entrada definitiva abaixo; não houve Efí, OAuth ou Pix real.
- Validação local desta correção: build sem erros e com quatro avisos de nulabilidade preexistentes em `Usuario`/`UsuarioService`; 35 testes unitários direcionados, 6 de preflight e 467 da suíte rápida aprovados, sem falhas ou ignorados. `INDICA2_TEST_MYSQL_CONNECTION` estava ausente, portanto nenhuma das 121 integrações nem a migration 012 foi executada.

### Corrigido após execução MySQL de 121 casos

- A execução intermediária registrou 119 aprovados, 2 falhos e 0 ignorados. As falhas ficaram restritas a `AplicarAsync_QuandoLeaseDeEnvioForValido_DeveExigirReconciliacaoSemMutacao` e `AplicarAsync_QuandoLeaseDeEnvioExpirar_DeveExigirReconciliacaoSemMutacao`.
- Os dois testes falhavam antes de chamar `AplicarAsync`: `resultado = NULL` em uma auditoria aberta tornava o `CONCAT` do snapshot nulo, `GROUP_CONCAT` devolvia `DBNull` e o cast para `string` lançava `InvalidCastException`. Não há evidência desses erros de defeito na produção.
- `ObterSnapshotAuditoriaAsync` agora representa `resultado` nulo e protege o histórico vazio de `GROUP_CONCAT`, preservando a ordenação e a comparação integral da auditoria antes/depois.
- Este resultado intermediário foi superado pela execução definitiva de 121 aprovados registrada abaixo. Não houve Efí, OAuth ou Pix real.

### Validação MySQL definitiva do PR #32

- Execução realizada pelo usuário com MySQL de testes configurado: **121 executados, 121 aprovados, 0 falhos e 0 ignorados**; testes em 19,7 segundos e comando concluído com sucesso em 20,6 segundos.
- Esse resultado supera o registro intermediário de 119 aprovados e 2 falhos. A migration 012 e o schema da fixture foram validados, assim como lease persistente de Envio, recuperação idempotente, bloqueio de aplicação/reconciliação, concorrência, rollback e rejeição de executor antigo.
- A representação determinística de `resultado = NULL` e a eliminação do cast inseguro de `DBNull` no snapshot de auditoria foram confirmadas pelos dois testes anteriormente afetados.
- Não houve Efí real, OAuth real, Pix real ou dados financeiros de produção. Não há declaração sobre remoção de bancos temporários, pois essa confirmação não foi fornecida.

## 2026-09-09 — Validação Definitiva do PR #31

### Validação

- Build limpo: sucesso, 0 erros e 0 warnings.
- Preflight MySQL: 6 aprovados, 0 falhos, 0 ignorados.
- Stores e reconciliação Pix: 33 aprovados, 0 falhos, 0 ignorados, em 15,7 segundos.
- Script oficial MySQL (`pwsh -NoProfile -File .\scripts\Invoke-MySqlIntegrationTests.ps1 -RequireMySql`): 105 executados, 105 aprovados, 0 falhos, 0 ignorados; testes em 16,0 segundos, comando em 17,0 segundos, um único preflight `SELECT 1`, banco temporário exclusivo e migrations 001–011 aplicadas. A migration 011 e o lease persistente foram validados contra MySQL real.
- Suíte rápida (`dotnet test IndicaA2.slnx --no-restore --filter "Category!=MySqlIntegration&FullyQualifiedName!~EfiPixSandboxIntegrationTests&FullyQualifiedName!~EfiPixTlsDiagnosticTests" --logger "console;verbosity=minimal"`): 463 executados, 463 aprovados, 0 falhos, 0 ignorados; testes em 44,1 segundos, comando em 69,9 segundos e exit code 0.

### Confirmado

- Materialização `CHAR(36)` como `Guid` pelo MySqlConnector tratada por `ObterGuid`/`ObterGuidOpcional`, inclusive no snapshot de integração.
- Timeout concorrente anterior confirmado como consequência da `InvalidCastException` anterior ao provider.
- Lease de cinco minutos pelo horário MySQL, recuperação da mesma Consulta, proteção contra executor antigo, preservação de `identificador_provider`/`codigo` e aplicação financeira atômica/idempotente validados.
- Preflight mantém bloqueio contra execução acidental das 105 integrações sem configuração explícita.

### Segurança e escopo

- Nenhuma chamada Efí real, OAuth real, Pix real ou dado financeiro de produção foi utilizado. MySQL foi usado exclusivamente na suíte de integração.
- O PR permanece draft e não há liberação para produção. Não foi fornecida confirmação independente sobre a inexistência posterior de bancos temporários; esta entrada não declara essa verificação.
- Os registros abaixo que mencionam pendência MySQL ou 29 falhas de API são históricos intermediários, superados por esta validação definitiva.

## 2026-09-09 — Compatibilidade de Materialização GUID no MySQL — PR #31

### Corrigido

- A primeira execução real MySQL revelou que `CHAR(36)` pode ser materializado pelo `MySqlConnector` como `Guid`, tornando incompatível o uso de `GetString` em identificadores.
- Os stores de aplicação de resultado e reconciliação usam `MySqlDataReaderExtensions.ObterGuid`/`ObterGuidOpcional`; o snapshot de `usuario_indicador_id` do teste de integração usa a mesma extensão.
- O timeout de duas reconciliações concorrentes era efeito da `InvalidCastException` anterior ao sinal do provider e não foi alterado.

### Pendente

- **Registro intermediário superado:** a validação completa posterior das 105 integrações MySQL foi concluída com 105 aprovados, conforme a entrada de validação definitiva.

## 2026-09-08 — Execução Controlada de Integrações MySQL — PR #31

### Alterado

- Os 105 testes de integração MySQL, em 13 classes, receberam a categoria única `MySqlIntegration`; nenhum teste ou asserção foi removido.
- As integrações podem ser descobertas pelo VSTest para aplicação do filtro, mas não são executadas nem contabilizadas como ignoradas na suíte rápida; isso impede conexões, migrations, escritas e retries MySQL.
- `scripts/Invoke-MySqlIntegrationTests.ps1` requer PowerShell 7.4+. Sem variável, o modo opcional retorna `0` com `SKIPPED`; `-RequireMySql` retorna `2`. Nenhum deles chama `dotnet test`. Com variável, há um único preflight `SELECT 1` e somente então a suíte MySQL; falha não inicia bootstrap/migrations e não há retries.
- Script e fixture calculam o marcador efêmero SHA-256 sobre o mesmo texto original da variável, sem normalização. Execução direta da categoria continua fazendo uma única sondagem por processo antes do bootstrap.

### Validação

- Build: sucesso, 0 erros e 4 avisos de nulabilidade preexistentes em `Usuario`/`UsuarioService`, fora deste escopo.
- A descoberta atual da suíte rápida é 463: 457 testes anteriores + 6 testes de preflight. O resultado histórico 461 corresponde a quando havia quatro testes; a investigação registrou 462 após o quinto; o sexto cobre os códigos de saída do script sem variável.
- Preflight específico: 6 aprovados, 0 falhos, 0 ignorados. **Registro intermediário superado:** essa execução apresentou 434 aprovados e 29 falhos. Uma execução limpa posterior da mesma suíte registrou 463 aprovados, 0 falhos e 0 ignorados. Nenhuma alteração de código da API faz parte dos commits corretivos desta etapa; portanto, esta documentação não atribui uma causa definitiva às falhas intermediárias.
- Sem `INDICA2_TEST_MYSQL_CONNECTION`, não houve MySQL, migration, Efí, OAuth ou Pix real. Integrações não foram declaradas aprovadas.

## 2026-09-08 — Recuperação de Reconciliação com Lease — PR #31

### Corrigido

- A coordenação anterior deixava uma Consulta aberta bloquear permanentemente o pagamento após queda do processo. A migration 011 adiciona token e expiração em `pagamentos_pix`, sem tabela nova nem alteração financeira.
- **Lease de reconciliação: 5 minutos, medidos pelo horário do MySQL.** Usa `UTC_TIMESTAMP(6)`, sem renovação automática. Após expiração, uma reconciliação explícita assume novo token e reutiliza a mesma Consulta aberta.
- Consulta ativa impede nova reconciliação; token antigo ou expirado não autoriza finalização, liberação ou sobrescrita. Consulta, eventual recuperação do Envio e liberação do lease são atômicas. Expiração durante a finalização provoca rollback.
- Exceção/cancelamento do provider finaliza `Indeterminado` e libera somente um lease válido; falha de persistência continua explícita e recuperável após expiração. Provider permanece fora da transação; nenhum retry automático foi criado.
- Recuperação do Envio preserva `identificador_provider` e `codigo` da evidência conclusiva persistida, sem apagar valores válidos com null/branco.
- Aplicação financeira bloqueia Consulta aberta ou qualquer lease pendente, inclusive expirado, sem recuperar auditoria. As transições de Domain existentes são executadas sobre entidades reidratadas sob lock antes dos updates atômicos de PagamentoPix/Cashback.

### Testes e implantação

- Nenhum teste do HEAD `f313f0c` foi removido. Cobertura anterior restaurada/substituída por testes de token, falhas, cancelamento, concorrência determinística, metadados, idempotência, rollback e tentativas 1–5. A tabela individual de substituições está em [Implementações](Implementacoes.md#cobertura-restauradasubstituída).
- UP/DOWN da migration documentados. Interromper executores antigos antes da implantação; não há backfill. Consulta legada aberta sem lease exige regularização auditada separada, sem presumir abandono.
- Build final: sucesso, 0 erros e 0 warnings; aviso preexistente de `UsuarioService` observado em execução anterior, sem alteração fora do escopo.
- Suíte final: **562 testes; 457 aprovados; 0 falhos; 105 integrações MySQL ignoradas** por ausência de `INDICA2_TEST_MYSQL_CONNECTION`. Comando/filtro exatos em [Implementações](Implementacoes.md#validação-desta-revisão).
- Integrações e migration não foram validadas contra MySQL nesta execução. `git diff --check` sem erros; zero chamadas Efí/OAuth/Pix real. Documentos binários preservados; sem push ou merge.

## 2026-09-04 — Coordenação de Reconciliação e Aplicação de Resultado Pix

### Corrigido

- Eliminado o intervalo entre a leitura da auditoria e a liquidação financeira: aplicação e preparação de reconciliação agora se serializam pelo mesmo registro persistido de `pagamentos_pix`.
- A aplicação relê o ciclo atual sob transação e bloqueio de linhas, bloqueando liquidação quando existir Consulta aberta; evidências conclusivas conflitantes falham fechadas antes de qualquer alteração financeira.
- A preparação de Consulta foi movida para store transacional próprio. Ela persiste a auditoria antes da chamada ao provider e não cria Consulta nem chama provider quando a aplicação financeira já tiver concluído a ordem.
- Reforçada a coerência de `FalhaConfirmada`: tentativas 1–4 resultam em `Falhou`; somente a quinta resulta em `FalhaDefinitiva`.

### Validação

- Build da solução: sucesso, 0 erros e um aviso preexistente de nulabilidade em `UsuarioService`.
- Suíte local sem Efí externo: 442 aprovados, 0 falhos e 89 integrações MySQL ignoradas por ausência de `INDICA2_TEST_MYSQL_CONNECTION` no processo.

## 2026-09-04 — Aplicação Segura do Resultado de PagamentoPix

### Adicionado

- Caso de uso interno para transformar somente evidência conclusiva e já auditada do ciclo atual em estado financeiro interno, sem provider, envio, consulta ou mutação da auditoria.
- Transição de domínio `Cashback.Disponivel → Pago`, com idempotência em `Pago` e rejeição de estados não elegíveis.
- Store transacional MySQL que coordena `PagamentoPix.Concluido + Cashback.Pago` de forma atômica e aplica `FalhaConfirmada` sem alterar o Cashback.
- Cobertura para idempotência, concorrência, rollback e preservação de snapshots financeiros e da auditoria.

### Decisões

- `Confirmado` e `FalhaConfirmada` são descobertos exclusivamente no histórico persistido do ciclo atual; resultados de tentativas anteriores e evidências conflitantes não são aplicados.
- `FalhaConfirmada` não inicia retry. Política de nova tentativa, worker, webhook, seleção automática e observabilidade permanecem pendentes.

## 2026-09-03 — Reconciliação Segura de PagamentoPix

### Adicionado

- Caso de uso interno para consultar o provider pela referência idempotente original e registrar uma OperacaoPagamentoPix de Consulta antes da chamada externa.
- Correção do escopo histórico: a reconciliação ancora o ciclo no Envio cuja tentativa é igual a QuantidadeTentativas; resultados e consultas anteriores não decidem a tentativa Processando, e evidências conclusivas conflitantes no ciclo atual falham fechadas.
- Resultado seguro que diferencia ordem não aplicável, histórico já conclusivo e consulta executada, sem expor Dados Pix ou detalhes técnicos.
- Recuperação auditável de um único Envio aberto quando a nova consulta é conclusiva, com tratamento da finalização concorrente.
- Recuperação do Envio atual aberto quando uma Consulta conclusiva do mesmo ciclo já estiver persistida, sem nova consulta ao provider.

### Decisões

- Reconciliação nunca envia Pix, não incrementa tentativa e não altera PagamentoPix ou Cashback.
- Consulta anterior aberta não bloqueia nova consulta; resultados Pendente e Indeterminado preservam a evidência aberta para reconciliação posterior.
- Endpoint, worker, webhook, migration, retentativa e mudança no adapter Efí continuam fora do escopo.

## 2026-09-02 — Orquestração Segura de Envio PagamentoPix

### Adicionado

- Porta transacional específica para adquirir uma tentativa de PagamentoPix e criar sua auditoria de envio na mesma transação MySQL.
- Caso de uso interno PagamentoPixEnvioService, que só chama o provider depois do commit, usa snapshots da ordem, mapeia o resultado provider-agnostic e finaliza a operação de auditoria.
- Cobertura de Application e integração MySQL condicional para rollback, concorrência, chamada única ao provider simulado e preservação de snapshots.

### Decisões

- Perder o claim é resultado esperado: não chama provider nem cria auditoria.
- Depois da preparação, cancelamento, exceção ambígua ou falha de persistência da finalização não autorizam novo envio. A auditoria pode permanecer aberta para reconciliação futura.
- O resultado do provider não muda PagamentoPix nem Cashback; ambos permanecem fora de coordenação financeira até uma feature futura.
- Não foram criados endpoint, worker, webhook, migration, retentativa automática ou alteração no adapter Efí.

## 2026-09-02 — Auditoria Persistente de Operações de PagamentoPix

### Adicionado

- Registro provider-agnostic de início e finalização única de envios e consultas Pix, com referência idempotente canônica, resultado normalizado e identificação opaca opcional do provider.
- Persistência MySQL em `operacoes_pagamento_pix`, FK restritiva, índices de histórico/operações abertas e proteção concorrente por atualização condicional.

### Decisões

- A auditoria não armazena chave Pix, payload, token, credenciais, certificado ou mensagens externas completas; tampouco altera `PagamentoPix` ou `Cashback`.
- Orquestração de provider, webhook, reconciliação, worker e produção permanecem fora do escopo.

## 2026-08-31 — Adapter Efí Pix em Sandbox/Homologação

### Adicionado

- Adapter `EfiPixProvider` na Infrastructure por `HttpClient` direto, com OAuth, mTLS P12/PFX externo, cache em memória por escopo e bloqueio explícito de produção.
- Envio oficial v3 por `PUT /v3/gn/pix/{idEnvio}` (`pix.send`) e consulta oficial por `GET /v2/gn/pix/enviados/id-envio/{idEnvio}` (`gn.pix.send.read`), sempre usando `ReferenciaIdempotente` como `idEnvio`.
- Tradução isolada do protocolo Efí para `PixProviderResult`, sem expor SDK, HTTP, tokens, certificado, payload ou tipos Efí à Application.
- Cobertura unitária de OAuth, HTTP, cache, concorrência, expiração, cancelamento, falhas ambíguas, resultados normalizados e bloqueio de produção; teste de consulta sandbox é opcional e não envia Pix.
- Testes sandbox condicionais exigem configuração completa e são marcados como ignorados quando ela está ausente; o envio usa variáveis distintas para as chaves Pix pagadora e favorecida, sem registrar seus valores.

### Validação de homologação

- OAuth e mTLS foram validados previamente contra a Efí, com certificado externo carregado por `DefaultKeySet` e validação TLS padrão.
- O envio de homologação de R$ 0,01, o callback POST da Efí em receptor temporário e a consulta posterior pelo mesmo `idEnvio` foram confirmados manualmente.

### Decisões

- A integração adotou HTTP direto. A SDK EfiPay não foi instalada porque a documentação oficial atual privilegia envio v3, enquanto a POC anterior observou rota v2.
- `EM_PROCESSAMENTO` não confirma pagamento; timeout, transporte, resposta inválida, `409`, `429` e `5xx` são `Indeterminado` e exigem reconciliação antes de qualquer nova tentativa.
- Webhook próprio, autenticação/validação de callback em produção, worker, auditoria persistida, reconciliação, recuperação de ordens `Processando` após crash, coordenação de `PagamentoPix`/`Cashback`, retentativas pós-reconciliação, observabilidade e produção permanecem fora do escopo.

## 2026-08-28 — Fronteira Provider-Agnostic de PagamentoPix

### Adicionado

- Contrato `IPixProvider` na Application para envio e consulta/reconciliação de Pix, sem implementação concreta.
- Requests internos imutáveis com referência idempotente determinística por `PagamentoPix.Id`, no formato canônico `Guid.ToString("N")`.
- Resultado provider-agnostic que separa confirmação, falha confirmada, pendência e indeterminação, sem transportar mensagem técnica ou dados Pix.
- Testes de determinismo, segurança da chave Pix, semântica dos resultados e independência da Efí.

### Decisões

- `Pendente` e `Indeterminado` não são falhas e não permitem retentativa automática; ambos exigem consulta futura ao provider usando a mesma referência idempotente.
- Timeout ou interrupção local não permite devolver uma ordem `Processando` para `Falhou` nem reenviar dinheiro sem reconciliação.
- Esta etapa não altera `PagamentoPix`, `Cashback`, claim atômico, schema, migrations, API ou Infrastructure.

## 2026-08-26 — Claim Atômico de Processamento de PagamentoPix

### Adicionado

- Aquisição atômica no MySQL para iniciar processamento da ordem, usando `UPDATE` condicional parametrizado e `affected rows` como resultado do claim.
- Atualização indivisível para `Processando`, incremento da tentativa e `updated_at`; apenas `Pendente` e `Falhou` podem adquirir uma nova tentativa.
- Contrato de Application que diferencia PagamentoPix inexistente de uma ordem existente que não adquiriu o claim.
- Testes reais condicionais de concorrência com dois, cinco e dez executores independentes, além de estados, limite de cinco, snapshots, material criptográfico, Cashback e cancelamento.

### Decisões

- Perder o claim é comportamento esperado e retorna `false`; não há lock em memória como garantia financeira.
- O claim não cria ordem, não altera `Cashback`, não recriptografa Chave Pix e não adiciona endpoint HTTP, schema ou migration.
- Concorrência de processamento deixa de ser bloqueio para a futura integração financeira, mas provider, Efí, Pix real, webhook e confirmação de pagamento continuam pendentes.

## 2026-08-26 — API Administrativa de PagamentoPix

### Adicionado

- `PagamentosPixController` protegido pela policy `Administrador`, com criação exclusivamente por `CashbackId`, consultas por ID/cashback/beneficiário e cancelamento da ordem.
- Registro de `IPagamentoPixService` no composition root e exposição controlada de `CancelarAsync`, reutilizando a transição de domínio existente.
- Resposta `201 Created` com `Location` para a consulta por ID, além de mapeamento `404` para `PagamentoPixNaoEncontradoException`.
- Cobertura unitária e HTTP real para contrato administrativo, Bearer, `401`, `403`, `404`, `422`, ausência de Chave Pix e documentação OpenAPI das rotas protegidas.

### Decisões

- A API não aceita valor, beneficiário, chave Pix, tipo de chave, status ou tentativas do cliente; todos os snapshots são derivados pelo caso de uso já existente.
- Não foram expostos endpoints de processamento, envio, pagamento, confirmação, retentativa ou webhook. Criar, cancelar ou consultar uma ordem não altera automaticamente o Cashback para `Pago`.
- Concorrência de processamento segue como requisito bloqueante antes da integração com provider financeiro. Efí e Pix real continuam fora do escopo.

## 2026-08-26 — Autenticação contextual do snapshot de PagamentoPix

### Corrigido

- `PagamentoPixMySqlRepository` passou a proteger e descriptografar a chave Pix com AAD `PagamentoPix:v1`, autenticando `Id`, `CashbackId`, `UsuarioBeneficiarioId`, `Valor` e `TipoChavePix`.
- A serialização do contexto é determinística: GUIDs canônicos, valor monetário invariável com duas casas e enum persistido como inteiro.
- A troca integral de material criptográfico entre ordens, ou a alteração direta de qualquer snapshot autenticado, passa a falhar na autenticação AES-GCM.
- Status, quantidade de tentativas e `updated_at` não fazem parte do AAD; atualizações normais mantêm o material criptográfico e continuam válidas.
- `DadosPix` mantém os métodos originais sem AAD contextual, preservando a compatibilidade dos registros existentes.
- Buffers temporários de plaintext são apagados após criptografar ou converter a chave descriptografada em string.

### Decisões

- `encryption_version = 1` permanece a versão do material AES-GCM. `PagamentoPix:v1` identifica somente o esquema de contexto autenticado.
- Migration 009 não foi alterada; AAD é reconstruído a partir dos snapshots imutáveis e não precisa ser persistido.
- Concorrência de processamento permanece uma evolução obrigatória antes do envio Pix real, sem solução escolhida nesta etapa.

## 2026-08-25 — Persistência MySQL Segura de PagamentoPix

### Adicionado

- Migration `009_create_pagamentos_pix.sql`, tabela `pagamentos_pix`, `UNIQUE uq_pagamentos_pix_cashback_id` e FKs restritivas para cashback e usuário beneficiário, sem cascade.
- Reidratação controlada de `PagamentoPix`, `PagamentoPixMySqlRepository` e registro scoped de `IPagamentoPixRepository`.
- Persistência criptografada do snapshot de `ChavePix` com o protector AES-256-GCM já existente: ciphertext, nonce, tag e `encryption_version`; não há coluna plaintext nem segredo versionado.
- Atualização limitada a status, quantidade de tentativas e timestamp. Snapshots, ciphertext, nonce, tag e versão de criptografia permanecem imutáveis após a criação.
- Testes de reidratação, DI, bootstrap, schema, integridade, roundtrip, ausência de plaintext, adulteração criptográfica, concorrência e imutabilidade dos snapshots.

### Decisões

- Somente a violação de `uq_pagamentos_pix_cashback_id` é convertida para `PagamentoPixJaExisteException`; FKs e demais constraints permanecem erros reais do MySQL.
- `PagamentoPix.Concluido` persistido não atualiza automaticamente o Cashback. API, provider, Efí, envio Pix real e confirmação financeira continuam fora do escopo.

## 2026-08-25 — Domain e Application de PagamentoPix

### Adicionado

- Ordem interna `PagamentoPix`, seus snapshots financeiros e de Dados Pix, `StatusPagamentoPix`, contratos de repository/service, DTO de resposta seguro, mapper manual e exceções específicas.
- Criação exclusiva por `CashbackId`, aceita somente Cashback `Disponivel`, deriva valor e beneficiário do snapshot de Cashback e usa os Dados Pix cadastrados do beneficiário.
- Máquina de estados de tentativa: máximo de cinco, contagem no início, quinta falha para `FalhaDefinitiva`, sem sexta tentativa automática e cancelamento idempotente apenas em estados permitidos.
- Testes de Domain e Application para snapshots, regras de tentativa, elegibilidade, duplicidade, ausência de Dados Pix, `CancellationToken` e ausência de alteração de Cashback.

### Decisões

- `PagamentoPix` não paga nem marca Cashback como `Pago`; a confirmação real futura deverá atualizar ambos de modo confiável.
- A garantia definitiva contra concorrência é aplicada pela Infrastructure por `UNIQUE(cashback_id)`. API, provider e integração Efí continuam fora do escopo.

## 2026-08-25 — Infrastructure MySQL Segura de Dados Pix

### Adicionado

- Migration `008_create_dados_pix.sql`, tabela `dados_pix`, `UNIQUE(usuario_id)` e FK restritiva para `usuarios`, sem cascade.
- `DadosPixMySqlRepository`, registro de `IDadosPixRepository` e reidratação controlada de `DadosPix`.
- AES-256-GCM com chave externa em Base64 de 32 bytes, nonce aleatório de 12 bytes, tag de 16 bytes e `encryption_version`.
- Persistência exclusiva de ciphertext, nonce e tag; `ChavePix` não é gravada em texto puro nem incluída em mensagens de falha criptográfica.
- Tradução específica de `uq_dados_pix_usuario_id` para `DadosPixJaExisteException`.
- Testes de criptografia, reidratação, integração MySQL, ausência de plaintext, alteração de material criptográfico e adulteração autenticada.

### Pendente

- API de Dados Pix, PagamentoPix, Efí, providers financeiros, Pix real, webhook, OAuth e mTLS.

## 2026-08-24 — Dados Pix do Usuário

### Adicionado

- `DadosPix` e `TipoChavePix` (`Cpf`, `Cnpj`, `Email`, `Telefone` e `Aleatoria`), com `IDadosPixRepository`, DTOs, mapper manual, `IDadosPixService` e `DadosPixService`.
- Validações determinísticas e normalizações: CPF/CNPJ com dígitos verificadores, e-mail com estrutura coerente, telefone Pix brasileiro em representação numérica com `55` e UUID canônico para chave aleatória.
- Cobertura de Domain e Application para criação, alteração, remoção idempotente, ausência opcional, validações e `CancellationToken`.

### Decisões

- Um usuário pode ter zero ou uma configuração ativa de Dados Pix. Não possuir chave é permitido e não bloqueia os fluxos atuais de usuário, indicação ou cashback.
- `Cnpj` foi formalizado como extensão dos tipos de chave Pix originalmente previstos, sem alteração de cardinalidade ou comportamento dos fluxos atuais.
- A futura Infrastructure deverá criptografar `ChavePix` em repouso; algoritmo, gestão de chaves e persistência concreta continuam pendentes.
- A futura ordem de `PagamentoPix` usará snapshot da chave e do tipo; alterações futuras do cadastro não mudam registros históricos.
- Para o fluxo futuro foi formalizado: `Cashback 1 → 0..1 PagamentoPix`, até cinco tentativas por ordem, `FalhaDefinitiva` após a quinta falha, sem sexta tentativa automática, Cashback mantido em `Disponivel` e intervenção administrativa necessária.
- `PagamentoPix`, tentativas, Infrastructure, migration, API, Efí e integrações financeiras continuam fora do escopo.
- Para a futura Infrastructure de Dados Pix, foram definidos: `UNIQUE(usuario_id)` para garantir 0..1 configuração por usuário; criptografia em repouso de `ChavePix`, sem texto puro ou logs completos; e reidratação controlada de `Id`, `UsuarioId`, `TipoChavePix`, `ChavePix` descriptografada e timestamps, sem invocar métodos de domínio.

## 2026-08-24 — API Administrativa de Cashback

### Adicionado

- Controller administrativo, geração por pagamento, consultas, aprovação, cancelamento, registro de `ICashbackService` e mapeamentos 404 específicos.
- Cobertura de controller, autorização JWT, OpenAPI e ausência de endpoints de pagamento/Pix.

### Decisões

- Todos os endpoints exigem `Administrador`; nenhum contrato HTTP recebe snapshots financeiros. `Pago`, PagamentoPix e Efí permanecem fora do escopo.

## 2026-08-21 — Persistência MySQL de Cashback

### Adicionado

- Migration `007_create_cashbacks.sql`, tabela `cashbacks`, reidratação controlada, `CashbackMySqlRepository` e registro de `ICashbackRepository` na Infrastructure.
- Constraint `uq_cashbacks_pagamento_vistoria_id`, FKs restritivas para indicação, pagamento e usuário indicador, e atualização restrita a `status` e `updated_at`.
- Testes de reidratação, DI, bootstrap de schema e integração MySQL condicional para snapshots, status, timestamps, consultas, atualização e concorrência.

### Decisões

- Snapshots financeiros históricos não são recalculados na leitura. A violação de unicidade de pagamento é traduzida somente quando corresponde à constraint específica; outras duplicate keys continuam sendo erros MySQL.
- Aprovação administrativa, `PagamentoPix`, Efí e demais integrações financeiras permanecem fora desta etapa.

## 2026-08-21 — Domain e Application de Cashback

### Adicionado

- `Cashback`, `ICashbackRepository`, `ICashbackService`, `CashbackService`, DTO de resposta, mapper manual e exceções específicas.
- Geração exclusivamente por `PagamentoVistoriaId`, resolvendo a indicação por `VistoriaId` e o beneficiário por `UsuarioIndicadorId`.
- Snapshot financeiro de valor total pago, percentual fixo de 20% e valor de cashback calculado internamente com `decimal` e arredondamento monetário.
- Fluxo inicial `Pendente → Disponivel` por aprovação manual e cancelamento de `Pendente` ou `Disponivel`; não existe operação para marcar cashback como `Pago`.
- Cobertura de Domain/Application para cálculo, arredondamento, rastreabilidade, duplicidade, elegibilidade, aprovação, cancelamento e propagação de `CancellationToken`.

### Decisões

- Somente `PagamentoVistoria` confirmado fornece `ValorTotalPago`; pagamentos pendentes ou cancelados não geram cashback.
- O beneficiário é o usuário indicador, nunca o usuário indicado. A futura persistência deverá garantir `UNIQUE(pagamento_vistoria_id)` contra concorrência.
- Cashback, PagamentoPix, Efí, providers, API, migration e Infrastructure concreta continuam fora do escopo.

## 2026-08-21 — Cardinalidade única entre Indicação e Vistoria

### Adicionado

- `ObterPorVistoriaIdAsync` em `IIndicacaoRepository` e em `IndicacaoMySqlRepository`, com consulta SQL parametrizada.
- Migration `006_add_unicidade_vistoria_indicacoes.sql`, que cria `uq_indicacoes_vistoria_id` e impede duas indicações para a mesma vistoria, preservando múltiplos `NULL`.
- `VistoriaJaVinculadaOutraIndicacaoException`, emitida apenas quando a violação é `DuplicateKeyEntry` da constraint específica.
- Testes de Application e integração MySQL condicional para navegação reversa, ausência de vínculo, concorrência e múltiplos valores nulos.

### Decisões

- `Indicacao.VistoriaId` permanece a única fonte de verdade do relacionamento; `Vistoria` não recebe `IndicacaoId`.
- Não foi adicionada FK em `indicacoes.vistoria_id`, pois a compatibilidade de dados históricos não foi auditada. Nenhuma correção automática ou saneamento de dados foi executado.
- O suporte prepara somente a cadeia futura `PagamentoVistoria → Vistoria → Indicacao → UsuarioIndicadorId`; Cashback continua não implementado.

## 2026-08-21 — Persistência MySQL de Pagamento de Vistoria

### Adicionado

- Migration `005_create_pagamentos_vistoria.sql`, tabela com FK restritiva para `vistorias`, `DECIMAL(12,2)`, enum persistido como `INT`, `DATETIME(6)` e `UNIQUE(vistoria_id)`.
- `PagamentoVistoriaMySqlRepository`, reidratação segura sem executar `Confirmar()`, registro de DI e testes de integração contra banco temporário.
- `PagamentoVistoriaDuplicadoException`, emitida somente para `DuplicateKeyEntry` da constraint `uq_pagamentos_vistoria_vistoria_id`; outras violações MySQL não são mascaradas.

### Decisões

- A Application previne duplicidade, mas o MySQL é a garantia definitiva contra concorrência para uma vistoria possuir no máximo um pagamento.
- Somente pagamento confirmado fornece futuramente `ValorTotalPago`; cashback de 20% para `UsuarioIndicadorId` permanece fora do escopo. Efí continua adiada.

## 2026-08-20 — Domínio e Application de Pagamento de Vistoria

### Adicionado

- `PagamentoVistoria` como pagamento recebido do cliente pela A2, com valor decimal normalizado, vínculo obrigatório à vistoria e estados `Pendente`, `Confirmado` e `Cancelado`.
- Contrato de repository, DTOs, mapper manual, service, exceção específica e testes para o módulo inicial.

### Decisões

- Há no máximo um pagamento por vistoria na versão inicial; parcelas, reembolsos, recebimento Pix, provider, API, MySQL e DI não foram implementados.
- `PagamentoVistoria.Valor` é o valor registrado/esperado: em `Pendente` não representa dinheiro efetivamente recebido, em `Confirmado` passa a ser a futura fonte de `ValorTotalPago`, e em `Cancelado` nunca é elegível. O futuro cashback pertencerá ao usuário indicador e será `ValorTotalPago * 0.20m`; nenhum cálculo ou atualização foi introduzido.
- A futura Infrastructure deverá garantir `UNIQUE(vistoria_id)`, traduzir somente a violação dessa constraint e reidratar todos os campos persistidos sem invocar transições de domínio. A futura API administrativa mapeará `PagamentoVistoriaNaoEncontradoException` para `404 Not Found`.
- `StatusCashback` histórico foi preservado sem alteração. `PagamentoPix` permanece um futuro pagamento de saída da A2 ao indicador.

## 2026-08-17 — Consistência entre indicador e código no fluxo legado

### Corrigido

- A criação legada de indicação passou a exigir que `UsuarioIndicadorId` e `CodigoIndicacaoUsado` representem o mesmo usuário comum.
- O código informado é normalizado antes da comparação e da persistência do snapshot. Combinações inconsistentes, administradores e usuários históricos sem código são rejeitados com `DomainException` (422).
- O fluxo de criação por código para administradores não foi alterado.

## 2026-08-17 — Integração de código de indicação em Indicações

### Adicionado

- Caso de uso administrativo para criar indicação a partir de `CodigoIndicacao`, com normalização, busca do usuário indicador e snapshot canônico em `CodigoIndicacaoUsado`.
- DTO restrito `CreateIndicacaoPorCodigoDto`, endpoint protegido `POST /api/indicacoes/por-codigo` e exceção semântica `CodigoIndicacaoNaoEncontradoException` mapeada para 404.
- Cobertura de Application, controller, pipeline de autorização e integração MySQL condicional para o fluxo por código.

### Corrigido

- A ação de consulta por identificador passou a declarar explicitamente o nome utilizado por `CreatedAtAction`, evitando falha de geração da rota `Location` nos fluxos de criação.

### Decisões

- O endpoint legado `POST /api/indicacoes` não foi alterado. O fluxo por código é exclusivamente administrativo; não foi criada consulta pública de código.
- Formato inválido de código continua como violação de domínio e retorna 422, conforme o handler global já adotado.

## 2026-08-17 — Correção de invariantes e colisão concorrente de código

### Corrigido

- A construção normal de `Usuario` comum agora rejeita código de indicação nulo ou vazio; somente a reidratação histórica permite ausência temporária do valor.
- `UsuarioService` passou a considerar também colisões reais no `INSERT`: a violação específica de `uq_usuarios_codigo_indicacao` gera retry, limitado a cinco tentativas, sem recalcular o hash da senha.
- `UsuarioMySqlRepository` traduz somente a violação de chave duplicada referente ao código de indicação para `CodigoIndicacaoDuplicadoException`. A violação de unicidade do e-mail preserva o comportamento anterior.

### Testes

- Adicionados casos para as invariantes de criação/reidratação, colisão concorrente, limite de tentativas, hash único, e-mail duplicado e tradução real da constraint MySQL.

## 2026-08-17 — Código de Indicação

### Adicionado

- `CodigoIndicacao` em `Usuario`, destinado exclusivamente a usuários comuns, com formato oficial de oito caracteres alfanuméricos em maiúsculo e sem alteração, regeneração ou expiração.
- Geração criptograficamente segura por `ICodigoIndicacaoGenerator`/`CodigoIndicacaoGenerator`, verificação de colisão com no máximo cinco tentativas e proteção final por `UNIQUE` no MySQL.
- Consulta de usuário por código no contrato e repositório MySQL, persistência/materialização do campo e script incremental `004_add_codigo_indicacao_usuarios.sql`.
- Cobertura para domínio, Application, gerador, DI, reidratação e integração MySQL condicional.

### Decisões

- Código de indicação não é uma entidade nem uma API pública. O valor usado em `Indicacao.CodigoIndicacaoUsado` continua sendo o retrato histórico da indicação.
- A migração mantém o campo nullable para dados existentes. Nenhum dado histórico é gerado por SQL e nenhuma alteração destrutiva foi executada.

## 2026-08-12 — Autorização por Roles e Ownership

### Adicionado

- A autorizacao administrativa agora tambem exige `sub` presente, conversivel em `Guid` e diferente de `Guid.Empty`; identidade ausente ou invalida retorna `403 Forbidden`.

- Corrigida a materializacao de GUIDs MySQL: repositories agora aceitam retorno direto `Guid` ou string GUID valida, rejeitando `DBNull` obrigatorio, `Guid.Empty` e valores invalidos sem alterar o schema.

- Ajustada a comparacao temporal do round-trip MySQL para tolerancia de um microssegundo, compativel com `DATETIME(6)`; nenhum schema ou codigo de producao foi alterado.

- Testes reais de integracao MySQL para repositories de Usuario, Indicacao e Vistoria, em database temporario com prefixo obrigatorio `indicaa2_test_`.
- Cobertura de schema do zero, reidratacao, filtros, updates, constraint UNIQUE de email, FK de Vistoria e decimal de area; configuracao externa por `INDICA2_TEST_MYSQL_CONNECTION`, sem credenciais versionadas.

- Policies centralizadas, `ICurrentUser` por request e handlers OwnerOrAdmin para Indicações e Vistorias.
- Proteção Bearer para controllers de negócio, acesso administrativo e ownership de recursos por `sub`.
- Requisitos Bearer por operação protegida no OpenAPI, sem proteger o login.
- Cobertura de handlers, controllers e pipeline HTTP para 401, 403, roles, ownership e mitigação de IDOR.

### Decisões

- Autorização é responsabilidade exclusiva da API; Domain e Application continuam independentes de JWT e ASP.NET Core Authorization.
- `401` representa ausência ou invalidez de autenticação; `403`, autenticação válida sem permissão.

## 2026-08-11 — Autenticação JWT

### Adicionado

- BCrypt, busca de usuário por e-mail, `AuthService`, JWT Bearer e endpoint de login.
- Transformer OpenAPI para documentar o esquema HTTP Bearer/JWT, inicialmente sem requisito global de autorização.
- Claims de identidade e role, atualização de `UltimoLogin` e tratamento HTTP 401/403 para falhas de autenticação.

### Decisões

- Configuração JWT é externa; nenhuma senha, token ou chave real foi versionada.
- `EmailConfirmado` ainda não bloqueia login. Refresh token permanece pendente; autorização por recurso foi implementada posteriormente.

## 2026-08-11 — API de Vistorias e integração real com Indicações

### Adicionado

- `VistoriasController`, endpoints HTTP do módulo e registro scoped de `IVistoriaService` na API.
- Mapeamento HTTP 404 para `VistoriaNaoEncontradaException` e `UsuarioNaoEncontradoException`.
- Validação de existência da vistoria, correspondência entre usuário indicado e contratante e conclusão real da vistoria no `IndicacaoService`.
- Exemplos em `API.http` e testes de Application/API para integração, DI, exceções e `CancellationToken`.

### Decisões

- Não há sincronização automática entre os módulos: concluir uma vistoria não altera uma indicação até a execução explícita de `MarcarVistoriaConcluidaAsync`.
- Nenhum schema, trigger, cascade ou regra financeira foi acrescentado.

### Pendente

- Testes reais com MySQL, JWT/autenticação, preços, cashback, Pix, pagamentos, código de indicação e estratégia de exclusão/inativação de usuários.

## 2026-08-11 — Persistência MySQL de Vistorias

### Adicionado

- `Vistoria.Reidratar`, `VistoriaMySqlRepository`, script `003_create_vistorias.sql` e registro scoped de `IVistoriaRepository`.
- Tabela `vistorias` com FK restritiva para `usuarios(id)`, enums como `INT`, área como `DECIMAL(10,2)` e índice em `usuario_id`.
- Testes unitários de reidratação de Vistoria e de resolução de DI, sem depender de MySQL externo.

### Decisões

- `AtualizarAsync` persiste somente `status` e `updated_at`; não foi introduzido `DELETE` nem `ON DELETE CASCADE`.
- `DataAgendada` mantém seu significado de data/hora de negócio e é materializada sem conversão arbitrária de timezone.

### Pendente

- Testes de integração reais contra MySQL, API de Vistorias, integração com `IndicacaoService` e validação real de `VistoriaId`.
- JWT, autenticação, preços, cashback, Pix e pagamentos.

## 2026-08-11 — Módulo inicial de Vistorias

### Adicionado

- Domain e Application de Vistorias: entidade, enums, contrato de repository, DTOs, mapper manual, service e exceção específica.
- Ciclo de Vistoria: Agendada → Realizada → Concluida, com cancelamento permitido apenas enquanto Agendada.
- Testes unitários de invariantes, transições, idempotência, casos de uso e `CancellationToken` onde o contrato suporta.

### Decisões

- `UsuarioId` identifica o usuário contratante da vistoria.
- `TipoPlanta` permanece textual e nenhum cálculo financeiro foi adicionado.
- Não foram implementados MySQL, DI, API de Vistorias nem a integração com `IndicacaoService`.

## 2026-08-11 — API HTTP de Indicações

### Adicionado

- Composition root com Controllers, `AddInfrastructure`, `IIndicacaoService`, ProblemDetails e handler global de exceções.
- `IndicacoesController` e exemplos de todos os endpoints em `API.http`.
- Projeto `API.Tests` com testes de controller, handler de exceções e resolução de Dependency Injection sem MySQL externo.

### Alterado

- `Microsoft.AspNetCore.OpenApi` foi alinhado de 10.0.10 para 9.0.10, mantendo a API em `net9.0`.
- O endpoint e os tipos auxiliares de `weatherforecast` foram removidos.

### Configuração

- `ConnectionStrings:DefaultConnection` deve ser fornecida por `ConnectionStrings__DefaultConnection` ou user-secrets; nenhuma credencial foi versionada.

### Pendente

- JWT, autenticação, Vistorias, validação real de `VistoriaId`, integração real com MySQL, código de indicação, estratégia de exclusão/inativação, cashback, Pix e pagamentos.

## 2026-08-11 — Persistência MySQL de Usuários

### Adicionado

- `UsuarioMySqlRepository`, script `002_create_usuarios.sql`, reidratação controlada de `Usuario` e registro scoped de `IUsuarioRepository`.
- Testes sem MySQL externo para reidratação de usuários e registro de Dependency Injection.

### Alterado

- `IUsuarioRepository` foi consolidado, removendo o overload redundante de `ExistePorEmailAsync` e `ObterPorCodigoIndicacaoAsync`, cujo módulo permanece pendente.
- `RemoverAsync` foi removido dos contratos de repository e service até a definição formal da estratégia de exclusão ou inativação.

### Observações

- Nenhuma coluna de código de indicação e nenhum `DELETE` físico foram introduzidos.

## 2026-08-10 — Correção de invariantes de reidratação de indicações

### Corrigido

- `Indicacao.Reidratar` passou a rejeitar valores `Guid.Empty` em `UsuarioIndicadoId` e `VistoriaId`.
- O status `Pendente` passou a ser incompatível com uma vistoria vinculada durante a reidratação.
- Adicionada cobertura automatizada para as novas invariantes e para a reidratação válida de uma indicação cancelada com vistoria vinculada.

## 2026-08-10 — Persistência MySQL de Indicações

### Adicionado

- MySqlConnector e Infrastructure para persistência de `Indicacao`.
- `MySqlConnectionFactory`, `IndicacaoMySqlRepository` e registros iniciais de Dependency Injection.
- Script idempotente `database/001_create_indicacoes.sql`.
- Reidratação interna e validada da entidade persistida.
- Projeto `Infrastructure.Tests` com testes unitários sem banco externo.

### Removido

- `src/Infrastructure/Class1.cs`, placeholder sem uso do template.

### Pendente

- Connection string real e composition root na API.
- Testes de integração MySQL, Vistorias, validação real de `VistoriaId`, cashback, Pix, pagamentos e código de indicação.

## 2026-08-07 — Testes automatizados do módulo de Indicações

### Adicionado

- Solução `IndicA2.slnx` com projetos Domain, Application, Infrastructure e testes.
- Projetos `Domain.Tests` e `Application.Tests` com xUnit e Moq.
- Cobertura dos comportamentos da entidade `Indicacao` e dos casos de uso de `IndicacaoService`.

### Corrigido

- Removida a validação duplicada de autoindicação no service, preservando a invariável no Domain.
- Padronizadas as assinaturas de `IIndicacaoRepository`.
- Corrigidos imports de exceções e uma chamada compatível com o contrato de `IUsuarioRepository`.

### Pendente

- Repository concreto, MySQL, Dependency Injection, API/controllers e validação real de `VistoriaId`.
- Vistorias, cashback, Pix, pagamentos e código de indicação.
- `docs/Readme.md` e `docs/Arquitetura.md` foram preservados sem alteração nesta tarefa devido à inconsistência entre a extensão `.md` e o formato Word binário interno.

## 2026-08-05 — Implementação controlada do módulo de Indicações

### Adicionado

- `IIndicacaoRepository` como contrato de persistência.
- DTOs, interface, mapper manual e service da camada Application.
- `IndicacaoNaoEncontradaException`.
- Casos de uso de criação, consultas, vínculo de usuário indicado, vínculo de vistoria, conclusão e cancelamento.

### Alterado

- `Indicacao` passou a bloquear autoindicação também na camada Domain.

### Pendente

- Implementação concreta do repository, banco MySQL, API e Dependency Injection.
- Integração com Vistorias para validar a existência da vistoria.
- Cashback, Pix, pagamentos e código de indicação.

## 2026-08-05 — Refatoração do início do módulo de Indicações

### Alterado

- Renomeado `ClienteIndicadoraId` para `UsuarioIndicadorId` em `Indicacao`.
- Adicionado vínculo opcional `UsuarioIndicadoId` e seu método de domínio.
- Simplificado `StatusIndicacao` para o ciclo de indicação.
- Removido o estado financeiro de cashback da entidade `Indicacao`.

### Observações

- `Cliente.cs` e `TipoChavePix.cs` não estavam presentes no projeto antes desta refatoração.
- O controle financeiro de cashback e os dados Pix permanecem pendentes de módulo próprio.


## 2026-11-14 — Fechamento operacional do MVP

- Migration 017 com versão de credenciais, tokens de conta e outbox de e-mail.
- Recuperação, confirmação e alteração autenticada de senha, com revogação das sessões antigas.
- Mailpit opt-in para homologação, relatórios administrativos e exportação CSV.


## 2026-11-16 — Aceite operacional do MVP

- Abertura simplificada com Open, atalhos Windows, orientação inicial e operação responsiva.
- Rótulos por domínio, ajustes de acessibilidade, prevenção de duplo submit nos formulários administrativos principais, divisão do bundle e recuperação de erros de tela.
- Aceite Chromium e axe no Compose descartável, com migrations reais e limpeza do perfil.


## Experiência da cliente

- Portal com cabeçalho próprio, resumo de indicações e valores por estado, compartilhamento e listas acessíveis.
- Dados Pix em diálogo com chave mascarada, proteção contra envio duplicado e retorno de foco. Notificações e segurança acessíveis pela navegação da cliente.
- Identidade A2 aplicada a login, indicação pública, pagamento e fluxos de conta, sem dependências adicionais ou alterações financeiras.
- Aceite Chromium ampliado para persistência do Pix mascarado, autenticação da cliente, navegação, acessibilidade e reflow.

## Centralização do login

A altura mínima da viewport no próprio cartão, somada à margem vertical externa, podia causar rolagem desnecessária. O contêiner agora centraliza o cartão dentro da viewport e inclui o espaçamento nessa altura. A marca A2 Engenharia ganhou destaque somente no login.


## Identidade visual oficial da A2

As marcas tipográficas deram lugar aos PNGs oficiais no login, no portal, na administração e nos cabeçalhos públicos. A sidebar mantém “Administração” em texto e escolhe a composição horizontal em telas estreitas. A aplicação passou a usar favicons locais derivados do símbolo oficial.

## Notificações e formulários

Notificações passaram a exibir títulos, contexto autorizado, horário, estado de leitura e atalhos internos. Os formulários de usuário e indicação formatam telefones brasileiros. Login, recuperação, cadastro e edição usam validação de e-mail em português. Vistorias preservam horário civil, e relatórios validam e exibem datas de calendário em português.

## Prefixo fixo em telefones brasileiros

Os telefones de contato mostram +55 separado do número editável. A interface distingue vazio obrigatório, número incompleto, DDD inválido, formato inválido e código estrangeiro. Cadastro e edição usam a representação canônica para números novos ou alterados.

## Limpeza de CSS e documentação de e-mail

- Removido `.public-referral`, preservando `.portal` e `.opaque-protocol`.
- Esclarecidos os fluxos de conta, os eventos elegíveis da jornada e as condições para envio de e-mail em produção.

## Mensagens operacionais orientativas

- Bloqueios conhecidos recebem código estável e próximo passo, com orientações antes de concluir vistoria. Login, recuperação e falhas técnicas preservam mensagens seguras.

## Homologação do pagamento de vistoria

- Aceite Pix descartável com geração de cobrança, página de pagamento e confirmação pela inbox usando uma fronteira externa fictícia. Orientação e conteúdo copiável seguem o estado da cobrança.
