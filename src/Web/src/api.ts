import type { Sessao } from './types'
import { orientacaoOperacional } from './errosOperacionais'
const SESSION_KEY = 'indicaa2.session'
let memory: Sessao | null = null
export function readSession(): Sessao | null {
  try {
    const candidate = memory ?? JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null')
    if (!candidate || typeof candidate.accessToken !== 'string' || !candidate.accessToken ||
        ![1, 2].includes(candidate.tipoUsuario) || Date.parse(candidate.expiresAtUtc) <= Date.now() ||
        !Number.isFinite(Date.parse(candidate.expiresAtUtc))) {
      memory = null; sessionStorage.removeItem(SESSION_KEY); return null
    }
    return candidate
  } catch { sessionStorage.removeItem(SESSION_KEY); return null }
}
export function saveSession(session: Sessao | null, senhaAlterada = false) {
  memory = session
  if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  else sessionStorage.removeItem(SESSION_KEY)
  window.dispatchEvent(new CustomEvent('session-change', { detail: { senhaAlterada } }))
}
export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public campo?: string) { super(message) }
}
// Somente códigos conhecidos alteram a orientação por status.
export function problemMessage(status: number): string {
  return ({ 400: 'Verifique os campos informados.', 401: 'Sessão expirada ou credenciais inválidas.',
    403: 'Você não tem permissão para esta operação. Volte à área disponível para o seu perfil.',
    404: 'Registro não encontrado. Atualize a lista e confira se ele continua disponível.',
    409: 'O registro já existe ou foi alterado. Atualize os dados antes de continuar.',
    422: 'A operação não é permitida para os dados ou o estado atual. Atualize o registro ou revise os campos.',
    429: 'Limite de solicitações atingido. Aguarde antes de tentar novamente.' } as Record<number, string>)[status]
    || 'Não foi possível concluir a operação. Consulte o estado atual antes de tentar novamente.'
}
export function mensagemApi(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof TypeError) return 'Não foi possível conectar. Verifique a rede e consulte o estado atual antes de repetir a ação.'
  return problemMessage(500)
}

export async function erroDaResposta(response: Response): Promise<ApiError> {
  if ([400, 404, 409, 422].includes(response.status)) {
    try {
      const body: unknown = await response.json()
      if (body && typeof body === 'object' && 'code' in body && typeof body.code === 'string') {
        const orientacao = orientacaoOperacional(body.code)
        if (orientacao) return new ApiError(response.status, orientacao.mensagem, body.code, orientacao.campo)
      }
    } catch {
      // Respostas antigas, vazias ou fora do contrato usam a mensagem por status.
    }
  }
  return new ApiError(response.status, problemMessage(response.status))
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const session = readSession()
  const response = await fetch('/api' + path, { ...options, headers: {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(session ? { Authorization: 'Bearer ' + session.accessToken } : {}),
    ...options.headers,
  } })
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login') saveSession(null)
    if (response.status === 403) window.dispatchEvent(new Event('access-denied'))
    throw await erroDaResposta(response)
  }
  return response.status === 204 ? null as T : response.json() as Promise<T>
}
export const send = <T,>(path: string, method: string, body?: unknown, signal?: AbortSignal) =>
  api<T>(path, { method, signal, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
