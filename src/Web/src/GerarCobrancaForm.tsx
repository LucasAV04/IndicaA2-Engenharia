import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError, mensagemApi, send } from './api'
import { ErrorBox } from './components'
import { useEnvioUnico } from './useEnvioUnico'

export default function GerarCobrancaForm({ pagamentoId }: { pagamentoId: string }) {
  const client = useQueryClient()
  const enviar = useEnvioUnico()
  const [copiado, setCopiado] = useState(false)
  const [erroCopia, setErroCopia] = useState(false)
  const mutation = useMutation({
    mutationFn: async () => {
      const cobranca = await send<{ id: string }>('/cobrancas-pix-vistoria/por-pagamento/' + pagamentoId, 'POST', undefined, AbortSignal.timeout(15_000))
      return send<{ link: string }>('/cobrancas-pix-vistoria/' + cobranca.id + '/link', 'POST', undefined, AbortSignal.timeout(15_000))
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['cobrancas'] })
      void client.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
  return <section>
    <p>O valor vem do pagamento persistido. Gerar um novo link invalida o link anterior. Uma resposta indeterminada não confirma nem cancela o pagamento.</p>
    {!mutation.isSuccess && <button disabled={mutation.isPending} onClick={() => void enviar(() => mutation.mutateAsync())}>{mutation.isPending ? 'Gerando…' : 'Salvar'}</button>}
    {mutation.isError && <ErrorBox message={mutation.error instanceof ApiError && mutation.error.status === 404
      ? 'Recebimento Pix indisponível para este pagamento. Confira o registro e se o recebimento está habilitado neste ambiente.'
      : mutation.error.name === 'TimeoutError' ? 'A geração não respondeu a tempo. Consulte a cobrança antes de tentar novamente.' : mensagemApi(mutation.error)} />}
    {mutation.data && <><p>Link disponível somente nesta janela.</p><a href={mutation.data.link} target="_blank" rel="noopener noreferrer">Abrir página de pagamento</a>{' '}<button onClick={() => {
      setErroCopia(false)
      void navigator.clipboard.writeText(mutation.data.link).then(() => setCopiado(true)).catch(() => setErroCopia(true))
    }}>Copiar link de pagamento</button><p aria-live="polite">{copiado ? 'Link copiado.' : ''}</p>{erroCopia && <ErrorBox message="Não foi possível copiar o link." />}</>}
    <Link to={'/cobrancas-pix-vistoria?pagamento=' + pagamentoId}>Ver cobrança</Link>
  </section>
}
