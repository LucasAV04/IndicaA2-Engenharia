import { useEffect, useLayoutEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { money, utcDate } from './format'
import { PublicoCliente } from './PublicoCliente'
import { lerFragmentoPrivado, limparFragmentoPrivado } from './fragmentoPrivado'

type Publica = { valor: number; status: number; venceEm: string | null; pixCopiaECola: string | null; confirmada: boolean }
const conteudoDemonstrativo = 'INDICAA2 DEMO SEM VALOR - NAO PAGUE'

function conteudoPagavel(conteudo: string | null, simulacao: boolean) {
  if (!conteudo) return false
  if (simulacao) return conteudo === conteudoDemonstrativo
  return conteudo.length <= 512 && /^000201[\x20-\x7E]+6304[0-9A-F]{4}$/.test(conteudo)
}

const estados = ['Preparando cobrança', 'Preparando cobrança', 'Aguardando pagamento', 'Aguardando conciliação', 'Confirmação em processamento', 'Pagamento confirmado', 'Cobrança expirada', 'Cancelamento solicitado', 'Cobrança cancelada', 'Cobrança indisponível', 'Cobrança em revisão financeira']
export default function PagarPage() {
  const [token, setToken] = useState(lerFragmentoPrivado)
  const [data, setData] = useState<Publica | null>(null)
  const [error, setError] = useState<'transitorio' | 'limite' | 'terminal' | null>(null)
  const [copia, setCopia] = useState<'copiado' | 'falhou' | null>(null)
  const simulacao = document.getElementById('pix-smoke-banner') !== null
  useLayoutEffect(() => {
    limparFragmentoPrivado()
    const atualizar = () => {
      const proximo = lerFragmentoPrivado()
      limparFragmentoPrivado()
      if (!proximo || proximo === token) return
      setData(null)
      setError(null)
      setCopia(null)
      setToken(proximo)
    }
    window.addEventListener('hashchange', atualizar)
    return () => window.removeEventListener('hashchange', atualizar)
  }, [token])
  useEffect(() => {
    if (!/^[a-fA-F0-9]{64}$/.test(token)) return
    let disposed = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let controller: AbortController | undefined
    let timeout: ReturnType<typeof setTimeout> | undefined
    let falhas = 0
    const agendar = (delay: number) => { timer = setTimeout(() => void consultar(), delay) }
    async function consultar() {
      if (disposed) return
      if (document.visibilityState === 'hidden') { agendar(10000); return }
      controller = new AbortController()
      timeout = setTimeout(() => controller?.abort(), 15000)
      let retryAfter = 0
      let limite = false
      try {
        const response = await fetch('/api/public/cobranca-pix-vistoria', { headers: { Authorization: 'PaymentLink ' + token }, signal: controller.signal, cache: 'no-store', referrerPolicy: 'no-referrer' })
        if (disposed) return
        if (!response.ok && response.status !== 429 && response.status < 500) {
          setError('terminal'); setData(null); return
        }
        if (response.status === 429) {
          limite = true
          const header = response.headers.get('Retry-After')
          if (header) {
            const delay = /^\d+$/.test(header.trim()) ? Number(header) * 1000 : Date.parse(header) - Date.now()
            if (Number.isFinite(delay)) retryAfter = Math.max(0, delay)
          }
        }
        if (!response.ok) throw new Error('indisponivel')
        const value: Publica = await response.json()
        if (disposed) return
        setData(value); setError(null); falhas = 0
        if ([0, 1, 2, 3, 4, 7].includes(value.status)) agendar(10000)
      } catch {
        if (!disposed) {
          setError(limite ? 'limite' : 'transitorio')
          setCopia(null)
          const backoff = Math.min(60000, 10000 * 2 ** Math.min(falhas++, 3))
          // Retry-After é um limite inferior do servidor, inclusive se superar o backoff local.
          agendar(Math.max(backoff, retryAfter))
        }
      } finally { clearTimeout(timeout) }
    }
    void consultar()
    return () => { disposed = true; controller?.abort(); clearTimeout(timer); clearTimeout(timeout) }
  }, [token])
  const pix = !error && data?.status === 2 && conteudoPagavel(data.pixCopiaECola, simulacao) ? data.pixCopiaECola : null
  async function copiar() {
    if (!pix) return
    try { await navigator.clipboard.writeText(pix); setCopia('copiado') } catch { setCopia('falhou') }
  }
  return <PublicoCliente title="Pagamento de vistoria" categoria="Consulta de pagamento" variante="pagamento">
    {error && <p role="alert">{error === 'transitorio' ? 'Atualização temporariamente indisponível. A consulta será retomada automaticamente.' : error === 'limite'
      ? 'Limite de consultas atingido. A consulta será retomada automaticamente.' : 'Link inválido, expirado ou revogado. Solicite um novo link à A2.'}</p>}
    {!data ? <p role="status">Consulte um link de pagamento válido fornecido pela A2.</p> : <>
      <h2>{money(data.valor)}</h2>{data.venceEm && <p>Vencimento: {utcDate(data.venceEm)}</p>}<p role="status">{estados[data.status] || 'Conferência necessária'}</p>
      {data.status === 2 && !error && !pix && <p role="status">Código Pix indisponível. Aguarde a próxima consulta ou solicite orientação à A2.</p>}
      {pix && <>
        <p>{simulacao ? 'QR Code demonstrativo, sem valor bancário.' : 'Antes de confirmar no seu banco, confira o valor e o destinatário.'}</p>
        <QRCodeSVG value={pix} role="img" title={simulacao ? 'QR Code demonstrativo da vistoria' : 'QR Code Pix da vistoria'} size={240} marginSize={4} style={{ maxWidth: '100%', height: 'auto' }} />
        <label htmlFor="codigoPix">Pix copia e cola</label><textarea id="codigoPix" readOnly value={pix} />
        <button onClick={() => void copiar()}>Copiar código Pix</button><p aria-live="polite">{copia === 'copiado' ? 'Código copiado.' : copia === 'falhou' ? 'Não foi possível copiar. Selecione o código no campo acima.' : ''}</p>
      </>}
    </>}
  </PublicoCliente>
}
