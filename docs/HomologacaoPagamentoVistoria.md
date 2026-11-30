# Homologação do pagamento Pix da vistoria

## O que já estava implementado

| Recurso | Implementação e acesso | Bloqueio e ajuste |
| --- | --- | --- |
| Pagamento vinculado | **Pagamentos de vistoria → Novo pagamento**. A API usa o snapshot calculado da vistoria. | O seletor agora identifica também a cliente proprietária. |
| Geração, consulta e reemissão | **Pagamentos de vistoria → Gerar cobrança Pix** e **Cobranças Pix de vistoria**. O store reutiliza a cobrança, preserva o txid, aplica leases e restringe reemissão. | O perfil padrão desativa recebimento. A interface orienta conferir o registro e a configuração e limita a espera na geração pelo pagamento. |
| QR e Pix Copia e Cola | **Abrir página de pagamento**, em `/pagar`. O link privado é capturado, removido da URL e enviado por header. O QR é gerado localmente com o conteúdo protegido da cobrança. | O conteúdo some em estados não pagáveis ou quando a consulta falha. A página mostra estado, valor, validade e retorno da cópia. |
| Confirmação financeira | Inbox, deduplicação, consulta de evidência e confirmação transacional. O adapter Efí oficial é usado no ambiente autorizado. | O harness descartável substitui somente a fronteira externa e envia a evidência pela inbox. |
| Conclusão e cashback | **Vistorias → Realizar → Concluir**. A confirmação é requisito e a repetição é idempotente. | O aceite verifica o bloqueio, a liberação e o cashback disponível. |

## Demonstração local

Com Docker disponível, execute:

```powershell
pwsh -NoProfile -File ./scripts/Invoke-Homologation.ps1 -Action PixDemo -Disposable
```

1. Abra `https://localhost:19443` e entre com a conta fictícia de `.homologacao-pix-smoke/admin.json`, localmente. Use o certificado apenas nessa sessão de demonstração.
2. Em **Usuários**, cadastre indicadora e indicada fictícias. Em **Indicações**, crie a indicação com o código da indicadora e use **Vincular usuário**. Em **Tipos de planta** e **Tabela de preços**, cadastre valores fictícios.
3. Em **Vistorias**, cadastre a vistoria para a indicada. Em **Indicações**, use **Vincular vistoria**. Em **Pagamentos de vistoria**, use **Novo pagamento** e depois **Gerar cobrança Pix** na linha da indicada.
4. Abra **Abrir página de pagamento**. Confira valor, QR demonstrativo, Pix Copia e Cola e o aviso **SIMULAÇÃO — NÃO REALIZE PAGAMENTO**. O QR codifica texto simples de demonstração, sem chave, conta ou instrução de transferência.
5. Em outro terminal, sem fechar a página de pagamento, execute:

```powershell
pwsh -NoProfile -File ./scripts/Invoke-Homologation.ps1 -Action PixReceive -Disposable
```

6. Aguarde a atualização automática para **Pagamento confirmado**. Em **Vistorias**, use **Realizar** e **Concluir**. Em **Cashback** ou no portal da indicadora, confira o valor disponível e as notificações. Disponível não significa pago.
7. Volte ao terminal da demonstração e pressione Enter para descartar os recursos. Para o aceite automatizado, execute `-Action PixSmoke -Disposable` no mesmo script após instalar as dependências Web e o Chromium conforme o runbook.

O harness processa exatamente uma cobrança ativa ou já confirmada. Repetir o comando entrega o mesmo evento à inbox. Ele não confirma pagamentos via SQL e não abre nova rota. A imagem normal não contém o harness. A imagem de demonstração exige Homologation, a origem local, o marcador do projeto descartável e os flags normais de integrações desabilitados. O banco usa o volume do projeto isolado, sem portas externas. O envio de cashback e o SMTP externo permanecem desligados.

## Sandbox oficial da Efí

A jornada oficial exige conta e aplicação de homologação com os escopos de cobrança e leitura do Pix, credenciais OAuth e certificado cliente para o ambiente correto. Configure a chave recebedora autorizada, a origem HTTPS e, se autorizado, webhook com verificação mTLS e a cadeia da Efí de homologação. Para a cobrança imediata, preserve o txid de criação e use o conteúdo Pix devolvido pela API. Na homologação oficial, a Efí documenta confirmação simulada para cobranças até R$ 10,00 e manutenção no estado ativo acima desse valor. Use o procedimento do provedor, sem pagar o QR pelo aplicativo bancário. Consulte [Credenciais](https://dev.efipay.com.br/docs/api-pix/credenciais/), [Cobranças imediatas](https://dev.efipay.com.br/docs/api-pix/cobrancas-imediatas/), [Payload Locations](https://dev.efipay.com.br/docs/api-pix/payload-locations/) e [Webhooks](https://dev.efipay.com.br/docs/api-pix/webhooks/).

## Produção

Produção exige conta, chave recebedora, credenciais, certificados, domínio e webhook próprios, além de autorização expressa para habilitar recebimento e processamento. Credenciais ficam no mecanismo de segredos do ambiente. Esta entrega não chama a Efí, não cadastra webhook e não autoriza a ativação de produção.
