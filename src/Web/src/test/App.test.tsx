import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { erroDaResposta, saveSession } from '../api'
import { businessDate, utcDate, money } from '../format'
import type { Dashboard, Registro, Sessao } from '../types'

const session: Sessao = { accessToken: 'token-ficticio', usuarioId: 'admin', nome: 'Administradora', email: 'admin@example.invalid', tipoUsuario: 2, expiresAtUtc: '2099-01-01T00:00:00Z' }
const base = { id: 'registro-1', createdAt: '2026-09-01T12:00:00Z', updatedAt: '2026-09-01T12:00:00Z', status: 0 }
const usuario: Registro = { ...base, id: 'user-1', nome: 'Maria Cliente', email: 'maria@example.invalid', codigoIndicacao: 'ABC12345', status: 1 }
const dashboard: Dashboard = { tiposCadastrados: 0, tiposComPrecoAtivo: 0, tiposSemConfiguracao: 0, ultimaVersaoPreco: null, ultimoTipoPreco: null, totalUsuarios: 1, usuariosAtivos: 1, receitaConfirmada: 120.50, pagamentosPendentes: 20, cashbackDisponivel: 24.10, cashbackPago: 0, pixPendenteProcessando: 24.10, pixConcluido: 0, falhasPix: 0, falhasDefinitivasPix: 0, calculadoEmUtc: base.createdAt, indicacoes: { Pendente: 1 }, vistorias: { Agendada: 1 }, pagamentosVistoria: { Confirmado: 1 }, cashbacks: { Disponivel: 1 }, pagamentosPix: { Pendente: 1 } }
let data: Record<string, unknown>
let errors: Record<string, number>
let codes: Record<string, string>
let requests: { path: string; method: string; body: unknown }[]
const response = (value: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } })

beforeEach(() => {
  saveSession(null)
  data = { '/api/usuarios': [usuario], '/api/admin/dashboard': dashboard, '/api/admin/jornada/indicadores': {}, '/api/minha-conta': { nome: 'Cliente', codigo: 'ABCD1234', link: 'https://example.invalid/indicar/ABCD1234' }, '/api/minha-conta/dados-pix': null }
  errors = {}; codes = {}; requests = []
  vi.stubGlobal('fetch', vi.fn(async (input: string, init: RequestInit = {}) => {
    const method = init.method || 'GET'
    requests.push({ path: input, method, body: init.body ? JSON.parse(String(init.body)) : undefined })
    if (errors[input]) return response({ title: 'segredo-token-chave', detail: 'senha-privada', code: codes[input] }, errors[input])
    if (input === '/api/auth/login') return response(session)
    if (input === '/api/precos-vistoria/simular') return response({ precoId: 'preco', versao: 1, precoM2: 2, valorBase: 100, valorFinal: 100, simulacao: true })
    if (method !== 'GET') return response(null, 204)
    return response(data[input] ?? [])
  }))
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
})
it('dashboard sem preços retorna zero sem consultar módulos independentes', async () => {
  errors['/api/precos-vistoria'] = 500
  await act(async () => { mount('/') })
  const heading = await screen.findByRole('heading', { name: 'Tipos sem configuração' })
  expect(heading.parentElement).toHaveTextContent('0')
  expect(screen.getByText(/Nenhum preço publicado/)).toBeInTheDocument()
  expect(requests.map(r => r.path).sort()).toEqual(['/api/admin/dashboard', '/api/admin/jornada/indicadores'])
})
afterEach(() => vi.unstubAllGlobals())
it.each([[0, 0], [1, 0], [0, 1], [1, 1]])('dashboard separa %s cobranças de %s eventos divergentes', async (cobrancas, eventos) => {
  data['/api/admin/dashboard'] = { ...dashboard, cobrancasDivergentes: cobrancas, eventosDivergentes: eventos }
  mount('/')
  const heading = await screen.findByRole('heading', { name: 'Cobranças divergentes' })
  expect(heading.parentElement?.querySelector('strong')).toHaveTextContent(String(cobrancas))
  expect(screen.getByRole('heading', { name: 'Eventos divergentes' }).parentElement?.querySelector('strong')).toHaveTextContent(String(eventos))
  expect(screen.queryByRole('heading', { name: 'Recebimentos divergentes' })).not.toBeInTheDocument()
  expect(requests.map(r => r.path).sort()).toEqual(['/api/admin/dashboard', '/api/admin/jornada/indicadores'])
})
function mount(path = '/', authenticated = true) {
  if (authenticated) saveSession(session)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></QueryClientProvider>)
}
async function fill(label: string, value: string) { await userEvent.type(screen.getByLabelText(label, { exact: true }), value) }

describe('Sessão administrativa', () => {
  it('separa a viewport do cartão e exibe a marca fora dos títulos', () => {
    mount('/login', false)
    const pagina = screen.getByRole('main')
    const cartao = pagina.querySelector(':scope > .login-card')
    expect(pagina).toHaveClass('login-page')
    const marca = screen.getByRole('img', { name: 'A2 Engenharia & Diagnóstico' })
    expect(cartao).toContainElement(marca)
    expect(marca).toHaveAttribute('src', expect.stringContaining('horizontal-fundo-escuro'))
    expect(screen.queryByRole('heading', { name: /A2 Engenharia/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument()
  })

  it('usa a marca vertical na sidebar e preserva Administração como texto', () => {
    mount('/')
    const sidebar = within(screen.getByRole('complementary'))
    const marca = sidebar.getByRole('img', { name: 'A2 Engenharia & Diagnóstico' })
    expect(marca).toHaveAttribute('src', expect.stringContaining('vertical-fundo-escuro'))
    expect(sidebar.getByText('Administração', { exact: true })).toBeVisible()
  })

  it('usa a marca escura nas páginas públicas sem duplicar texto', async () => {
    mount('/esqueci-senha', false)
    const marca = await screen.findByRole('img', { name: 'A2 Engenharia & Diagnóstico' })
    expect(marca).toHaveAttribute('src', expect.stringContaining('horizontal-fundo-escuro'))
    expect(screen.queryByText('Engenharia', { exact: true })).not.toBeInTheDocument()
  })

  it.each([
    ['', null],
    ['+55 (79) 99999-9999', '5579999999999'],
    ['557933334444', '557933334444'],
  ])('envia telefone opcional ou canônico no cadastro com %s', async (entrada, esperado) => {
    mount('/usuarios')
    await userEvent.click(await screen.findByRole('button', { name: 'Novo usuário' }))
    const dialog = within(screen.getByRole('dialog'))
    const campo = dialog.getByLabelText('Telefone')
    expect(campo).toHaveValue('')
    expect(dialog.getByText('+55', { exact: true })).toBeVisible()
    await userEvent.type(dialog.getByLabelText('Nome', { exact: true }), 'Usuário fictício')
    await userEvent.type(dialog.getByLabelText('E-mail'), 'usuario@example.invalid')
    await userEvent.type(dialog.getByLabelText('Senha inicial'), 'senha-ficticia')
    if (entrada) {
      const user = userEvent.setup()
      await user.click(campo)
      await user.paste(entrada)
    }
    await userEvent.click(dialog.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(requests.find(r => r.method === 'POST')?.body).toMatchObject({ telefone: esperado }))
  })

  it('edita um telefone nacional e envia o novo contato com código do país', async () => {
    data['/api/usuarios'] = [{ ...usuario, telefone: '55999999999' }]
    mount('/usuarios')
    await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
    const dialog = within(screen.getByRole('dialog'))
    const campo = dialog.getByLabelText('Telefone')
    expect(campo).toHaveValue('(55) 99999-9999')
    fireEvent.change(campo, { target: { value: '7933334444' } })
    await userEvent.click(dialog.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(requests.find(r => r.method === 'PUT')?.body).toMatchObject({ telefone: '557933334444' }))
  })

  it('bloqueia colagem de apenas +55 e aceita limpar o telefone explicitamente', async () => {
    data['/api/usuarios'] = [{ ...usuario, telefone: '55999999999' }]
    const user = userEvent.setup()
    mount('/usuarios')
    await user.click(await screen.findByRole('button', { name: 'Editar' }))
    const dialog = within(screen.getByRole('dialog'))
    const campo = dialog.getByLabelText('Telefone')
    await user.clear(campo)
    await user.paste('+55')
    await user.click(dialog.getByRole('button', { name: 'Salvar' }))
    expect(await dialog.findByText('Complete o telefone com DDD.')).toBeVisible()
    expect(requests.some(r => r.method === 'PUT')).toBe(false)
    await user.clear(campo)
    await user.click(dialog.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(requests.find(r => r.method === 'PUT')?.body).toMatchObject({ telefone: null }))
  })

  it('preserva telefone antigo quando a edição não altera o contato', async () => {
    data['/api/usuarios'] = [{ ...usuario, telefone: 'ramal antigo 37' }]
    mount('/usuarios')
    await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByLabelText('Telefone')).toHaveValue('ramal antigo 37')
    expect(dialog.getByText(/Valor antigo preservado/)).toBeVisible()
    await userEvent.click(dialog.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(requests.find(r => r.method === 'PUT')?.body).toMatchObject({
      telefone: 'ramal antigo 37', email: usuario.email,
    }))
  })

  it('login válido envia credenciais e abre painel de administrador', async () => {
    mount('/login', false)
    await fill('E-mail', 'admin@example.invalid'); await fill('Senha', 'ficticia')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('heading', { name: 'Resumo operacional' })).toBeInTheDocument()
    expect(requests.find(r => r.path === '/api/auth/login')?.body).toEqual({ email: 'admin@example.invalid', senha: 'ficticia' })
    expect(sessionStorage.getItem('indicaa2.session')).toContain('token-ficticio')
    expect(localStorage.length).toBe(0)
  })
  it('login inválido não cria sessão nem mostra conteúdo do provider', async () => {
    errors['/api/auth/login'] = 401; mount('/login', false)
    await fill('E-mail', 'admin@example.invalid'); await fill('Senha', 'incorreta')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível entrar')
    expect(sessionStorage.getItem('indicaa2.session')).toBeNull()
    expect(document.body).not.toHaveTextContent('senha-privada')
  })
  it('usuário comum autenticado vai ao portal sem consultar administração', async () => {
    saveSession({ ...session, tipoUsuario: 1 }); mount('/', false)
    expect(await screen.findByRole('heading', { name: 'Minha conta' })).toBeInTheDocument()
    const marca = screen.getByRole('img', { name: 'A2 Engenharia & Diagnóstico' })
    expect(marca).toHaveAttribute('src', expect.stringContaining('horizontal-fundo-claro'))
    const decorativa = within(screen.getByRole('contentinfo')).getByAltText('')
    expect(decorativa).toHaveAttribute('src', expect.stringContaining('horizontal-fundo-claro'))
    expect(screen.getAllByRole('img', { name: 'A2 Engenharia & Diagnóstico' })).toHaveLength(1)
    expect(requests.every(r => r.path.startsWith('/api/minha-conta') || r.path.startsWith('/api/notificacoes'))).toBe(true)
    expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument()
  })
  it('rota protegida sem sessão volta ao login', () => {
    mount('/cashbacks', false)
    expect(screen.getByRole('heading', { name: 'Acesse sua conta' })).toBeInTheDocument()
  })
  it('logout remove sessão e dados do painel', async () => {
    mount(); await screen.findByText('R$ 120,50')
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(sessionStorage.getItem('indicaa2.session')).toBeNull()
    expect(screen.queryByText('R$ 120,50')).not.toBeInTheDocument()
  })
  it('401 tardio encerra sessão', async () => {
    mount(); await screen.findByText('R$ 120,50')
    errors['/api/admin/dashboard'] = 401
    await userEvent.click(screen.getByRole('button', { name: 'Atualizar resumo' }))
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(sessionStorage.getItem('indicaa2.session')).toBeNull()
  })
  it('403 leva ao acesso negado sem expor a resposta', async () => {
    errors['/api/admin/dashboard'] = 403; mount()
    expect(await screen.findByRole('heading', { name: 'Acesso negado' })).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent('segredo-token-chave')
  })
})

describe('Resumo operacional', () => {
  it('apresenta carregamento enquanto HTTP aguarda', async () => {
    let resolve!: (response: Response) => void
    vi.mocked(fetch).mockImplementationOnce(() => new Promise<Response>(r => { resolve = r }))
    mount()
    expect(screen.getByText('Carregando resumo…')).toBeInTheDocument()
    await act(async () => resolve(response(dashboard)))
    expect(await screen.findByText('R$ 120,50')).toBeInTheDocument()
  })
  it('exibe totais e status obtidos da API', async () => {
    mount()
    expect(await screen.findByText('R$ 120,50')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pix por status' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Usuários cadastrados' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Clientes' })).not.toBeInTheDocument()
  })
  it('exibe estado vazio com valores zero reais', async () => {
    data['/api/admin/dashboard'] = { ...dashboard, totalUsuarios: 0, receitaConfirmada: 0 }
    mount(); expect(await screen.findByText(/Ainda não há usuários/)).toBeInTheDocument()
  })
  it('exibe erro sem renderizar ProblemDetails sensível', async () => {
    errors['/api/admin/dashboard'] = 500; mount()
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar')
    expect(document.body).not.toHaveTextContent('segredo-token-chave')
  })
})

describe('Fluxos administrativos via HTTP', () => {
  it('envia horário civil 14:30 sem UTC e cria vistoria mesmo com Pix indisponível', async () => {
    errors['/api/pagamentos-pix'] = 500
    const clienteId = 'ca9a2547-d31f-4462-828b-241eae947831'
    const tipoId = '06becc5d-69fd-4676-a0c0-2463e5f7e434'
    data['/api/usuarios'] = [{ ...usuario, id: clienteId }]
    data['/api/tipos-planta'] = [{ id: tipoId, nome: 'Tipo fictício', ativo: true, possuiPrecoAtivo: true }]
    mount('/vistorias')
    await userEvent.click(await screen.findByRole('button', { name: 'Nova vistoria' }))
    await screen.findByLabelText('Cliente')
    await userEvent.selectOptions(screen.getByLabelText('Cliente'), clienteId)
    await userEvent.selectOptions(screen.getByLabelText('Pacote'), '0')
    await fill('Área (m²)', '50'); await userEvent.selectOptions(screen.getByLabelText('Tipo de planta'), tipoId)
    fireEvent.change(screen.getByLabelText('Data agendada'), { target: { value: '2026-09-22T14:30' } })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled())
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(requests.find(r => r.path === '/api/vistorias' && r.method === 'POST')).toBeDefined())
    const body = requests.find(r => r.method === 'POST' && r.path === '/api/vistorias')!.body as Record<string, unknown>
    expect(body.dataAgendada).toBe('2026-09-22T14:30')
    expect(body.dataAgendada).not.toMatch(/Z|[+-]\d\d:\d\d$/)
    expect(new Set(requests.filter(r => r.method === 'GET').map(r => r.path))).toEqual(new Set(['/api/vistorias', '/api/usuarios', '/api/tipos-planta']))
  })
  it('exibe horário de negócio retornado sem deslocar 14:30', async () => {
    data['/api/vistorias'] = [{ ...base, usuarioId: usuario.id, dataAgendada: '2026-09-22T14:30:00' }]
    mount('/vistorias')
    expect(await screen.findByText('22/09/2026 às 14:30')).toBeInTheDocument()
  })
  it('edita usuário sem consultar recursos não relacionados mesmo com Pix indisponível', async () => {
    errors['/api/pagamentos-pix'] = 500
    mount('/usuarios'); await screen.findByText(usuario.nome!)
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Operação concluída.')
    expect(requests.some(r => r.method === 'PUT')).toBe(true)
    expect(new Set(requests.filter(r => r.method === 'GET').map(r => r.path))).toEqual(new Set(['/api/usuarios']))
  })
  it('falha de usuários bloqueia somente formulário que exige seu seletor', async () => {
    errors['/api/usuarios'] = 500
    data['/api/vistorias'] = [{ ...base, usuarioId: usuario.id }]
    mount('/vistorias')
    await screen.findByRole('button', { name: 'Realizar' })
    await userEvent.click(await screen.findByRole('button', { name: 'Nova vistoria' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar os seletores')
    expect(screen.queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Fechar/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Realizar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(requests.some(r => r.method === 'PATCH')).toBe(true))
  })
  it('página exibe erro do próprio recurso sem consultar todas as listagens', async () => {
    errors['/api/usuarios'] = 500
    mount('/usuarios')
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar')
    expect(requests.map(r => r.path)).toEqual(['/api/usuarios'])
  })
  it('cada página carrega somente suas dependências declaradas', async () => {
    mount('/cashbacks')
    await screen.findByText('Nenhum registro encontrado.')
    expect(new Set(requests.map(r => r.path))).toEqual(new Set(['/api/cashbacks', '/api/pagamentos-vistoria', '/api/usuarios']))
  })
  it('lista usuários e filtra por código e status', async () => {
    data['/api/usuarios'] = [usuario, { ...usuario, id: 'user-2', nome: 'João', codigoIndicacao: 'OUTRO123', status: 2 }]
    mount('/usuarios'); await screen.findByText('Maria Cliente')
    await fill('Buscar', 'ABC12345')
    expect(screen.queryByText('João')).not.toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Status'), '2')
    expect(screen.getByText('Nenhum registro encontrado.')).toBeInTheDocument()
  })
  it('edita usuário sem campo de senha ou role e envia o id da rota', async () => {
    mount('/usuarios'); await screen.findByText('Maria Cliente')
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).queryByLabelText(/senha|role/i)).not.toBeInTheDocument()
    await userEvent.clear(screen.getByLabelText('Nome')); await fill('Nome', 'Maria Atualizada')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(requests.some(r => r.method === 'PUT' && r.path === '/api/usuarios/user-1')).toBe(true))
    expect(requests.find(r => r.method === 'PUT')?.body).toMatchObject({ id: 'user-1', nome: 'Maria Atualizada' })
  })
  it('Dados Pix mostram só máscara e substituição começa vazia', async () => {
    data['/api/usuarios/user-1/dados-pix'] = { id: 'dp', usuarioId: 'user-1', tipoChavePix: 0, chaveMascarada: '••••8909', updatedAt: base.updatedAt }
    mount('/usuarios'); await screen.findByText('Maria Cliente')
    await userEvent.click(screen.getByRole('button', { name: 'Dados Pix' }))
    expect(await screen.findByText('••••8909')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Substituir chave' }))
    expect(screen.getByLabelText('Nova chave Pix')).toHaveValue('')
    expect(screen.getByLabelText('Nova chave Pix')).toHaveAttribute('type', 'password')
  })
  it('cria indicação por código, sem digitar GUID', async () => {
    mount('/indicacoes')
    await userEvent.click(screen.getByRole('button', { name: 'Nova indicação' }))
    await fill('Código de indicação', 'ABC12345'); await fill('Nome da pessoa indicada', 'Pessoa Fictícia'); await fill('Telefone da pessoa indicada', '11999999999')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(requests.find(r => r.method === 'POST')?.path).toBe('/api/indicacoes/por-codigo'))
    expect(requests.find(r => r.method === 'POST')?.body).toMatchObject({ codigoIndicacao: 'ABC12345', telefoneIndicada: '5511999999999' })
  })
  it.each([
    ['/vistorias', { ...base, usuarioId: 'user-1', pacote: 0, areaM2: 50, tipoPlanta: 'Apartamento' }, 'Realizar', '/api/vistorias/registro-1/realizar'],
    ['/pagamentos-vistoria', { ...base, valor: 120.50 }, 'Gerar cobrança Pix', '/api/cobrancas-pix-vistoria/por-pagamento/registro-1'],
    ['/vistorias', { ...base, status: 1, usuarioId: 'user-1', pacote: 0, areaM2: 50, tipoPlanta: 'Apartamento' }, 'Concluir', '/api/vistorias/registro-1/concluir'],
  ])('%s executa transição permitida', async (path, row, button, target) => {
    data['/api' + path] = [row]; mount(path)
    await userEvent.click(await screen.findByRole('button', { name: button }))
    await userEvent.click(screen.getByRole('button', { name: button === 'Concluir' ? 'Confirmar conclusão da vistoria' : 'Salvar' }))
    await waitFor(() => expect(requests.some(r => r.path === target && r.method === (button === 'Gerar cobrança Pix' ? 'POST' : 'PATCH'))).toBe(true))
  })
  it('ordem Pix é automática e o painel não oferece criação ou envio manual', async () => {
    data['/api/cashbacks'] = [{ ...base, id: 'cashback-1', status: 1, valor: 20, usuarioIndicadorId: 'user-1' }]
    mount('/pagamentos-pix')
    await screen.findByText('Nenhum registro encontrado.')
    expect(screen.queryByRole('button', { name: 'Criar pagamento Pix' })).not.toBeInTheDocument()
    expect(requests.filter(r => r.method !== 'GET')).toHaveLength(0)
    expect(document.body).not.toHaveTextContent('Processar agora')
  })
  it('desabilita cancelamento incompatível e exige confirmação para o permitido', async () => {
    data['/api/vistorias'] = [{ ...base, status: 1, usuarioId: 'user-1' }]
    mount('/vistorias')
    expect(await screen.findByRole('button', { name: 'Cancelar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Realizar' })).toBeDisabled()
  })
  it('cancelamento exige confirmação antes da requisição', async () => {
    data['/api/pagamentos-vistoria'] = [{ ...base, valor: 20 }]; mount('/pagamentos-vistoria')
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(requests.filter(r => r.method === 'PATCH')).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))
    await waitFor(() => expect(requests.filter(r => r.method === 'PATCH')).toHaveLength(1))
  })
  it('orienta o próximo passo quando a conclusão depende de confirmação do pagamento', async () => {
    const path = '/api/vistorias/registro-1/concluir'
    data['/api/vistorias'] = [{ ...base, status: 1, usuarioId: 'user-1' }]
    errors[path] = 422
    codes[path] = 'vistoria_conclusao_pagamento_pendente'
    mount('/vistorias')
    await userEvent.click(await screen.findByRole('button', { name: 'Concluir' }))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText(/A falta de Dados Pix adia/)).toBeVisible()
    await userEvent.click(dialog.getByRole('button', { name: 'Confirmar conclusão da vistoria' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('O pagamento ainda não foi confirmado.')
    expect(dialog.getByRole('link', { name: 'Consultar pagamento vinculado' })).toHaveAttribute('href', '/pagamentos-vistoria')
    expect(dialog.queryByText('senha-privada')).not.toBeInTheDocument()
  })
  it('associa o bloqueio ao campo e mantém o cadastro preenchido', async () => {
    const path = '/api/usuarios'
    mount('/usuarios')
    await userEvent.click(await screen.findByRole('button', { name: 'Novo usuário' }))
    const dialog = within(screen.getByRole('dialog'))
    const email = dialog.getByLabelText('E-mail')
    await userEvent.type(dialog.getByLabelText('Nome', { exact: true }), 'Pessoa fictícia')
    await userEvent.type(email, 'cliente@example.invalid')
    await userEvent.type(dialog.getByLabelText('Senha inicial'), 'senha-ficticia')
    errors[path] = 422
    codes[path] = 'usuario_email_em_uso'
    await userEvent.click(dialog.getByRole('button', { name: 'Salvar' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('Já existe um usuário com este e-mail')
    expect(email).toHaveFocus()
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription(/Localize o cadastro/)
    expect(email).toHaveValue('cliente@example.invalid')
    expect(dialog.getByLabelText('Nome', { exact: true })).toHaveValue('Pessoa fictícia')
  })
  it.each([
    [429, 'Limite de solicitações atingido'],
    [500, 'Não foi possível concluir a operação'],
    [422, 'A operação não é permitida'],
  ])('ignora código desconhecido e detalhes não confiáveis em HTTP %s', async (status, texto) => {
    const erro = await erroDaResposta(response({ code: '__proto__', detail: 'senha-privada' }, status))
    expect(erro.message).toContain(texto)
    expect(erro.message).not.toContain('senha-privada')
  })
  it.each([
    ['Realizar', 'realizar', 'Salvar', 0, 'vistoria_realizar_cancelada', 'Não foi possível marcar a vistoria como realizada porque ela foi cancelada. Somente vistorias agendadas podem ser marcadas como realizadas. Atualize a lista para consultar a situação.'],
    ['Realizar', 'realizar', 'Salvar', 0, 'vistoria_realizar_concluida', 'Não foi possível marcar a vistoria como realizada porque ela já foi concluída. Somente vistorias agendadas podem ser marcadas como realizadas. Atualize a lista para consultar a conclusão.'],
    ['Cancelar', 'cancelar', 'Confirmar cancelamento', 0, 'vistoria_cancelar_realizada', 'Não foi possível cancelar a vistoria porque ela já foi realizada. Somente vistorias agendadas podem ser canceladas. Atualize a lista para consultar a situação.'],
    ['Cancelar', 'cancelar', 'Confirmar cancelamento', 0, 'vistoria_cancelar_concluida', 'Não foi possível cancelar a vistoria porque ela já foi concluída. Somente vistorias agendadas podem ser canceladas. Atualize a lista para consultar a conclusão.'],
    ['Concluir', 'concluir', 'Confirmar conclusão da vistoria', 1, 'vistoria_conclusao_vinculo', 'A indicação vinculada é incompatível com a vistoria. Confira o vínculo em Indicações antes de concluir.'],
  ])('mostra a orientação de %s para %s com código %s', async (acao, rota, confirmar, status, codigo, mensagem) => {
    const path = '/api/vistorias/registro-1/' + rota
    data['/api/vistorias'] = [{ ...base, status, usuarioId: 'user-1' }]
    errors[path] = 422
    codes[path] = codigo
    mount('/vistorias')
    await userEvent.click(await screen.findByRole('button', { name: acao }))
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.click(dialog.getByRole('button', { name: confirmar }))
    expect(await dialog.findByRole('alert')).toHaveTextContent(mensagem)
    expect(dialog.queryByText('senha-privada')).not.toBeInTheDocument()
    expect(requests.filter(r => r.path === path && r.method === 'PATCH')).toHaveLength(1)
  })
  it('orienta conferir o perfil quando gerar cobrança recebe 404', async () => {
    const path = '/api/cobrancas-pix-vistoria/por-pagamento/registro-1'
    data['/api/pagamentos-vistoria'] = [{ ...base, valor: 250 }]
    errors[path] = 404
    mount('/pagamentos-vistoria')
    await userEvent.click(await screen.findByRole('button', { name: 'Gerar cobrança Pix' }))
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.click(dialog.getByRole('button', { name: 'Salvar' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('se o recebimento está habilitado neste ambiente')
    expect(dialog.queryByRole('link', { name: 'Abrir página de pagamento' })).not.toBeInTheDocument()
    expect(requests.filter(r => r.method === 'POST').map(r => r.path)).toEqual([path])
  })
  it('erro de comando exibe mensagem segura de ProblemDetails', async () => {
    data['/api/cashbacks'] = [{ ...base, valor: 20 }]; errors['/api/cashbacks/registro-1/cancelar'] = 422
    mount('/cashbacks'); await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar cancelamento' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('A operação não é permitida')
    expect(document.body).not.toHaveTextContent('senha-privada')
  })
  it('formata moeda, percentual e datas em pt-BR', () => {
    expect(money(1234.56)).toMatch(/1\.234,56/)
    expect(utcDate('2026-09-01T12:00:00Z')).toMatch(/01\/09\/2026/)
    expect(businessDate('2026-09-22T14:30:00')).toBe('22/09/2026 às 14:30')
  })
  it('formulário valida campos obrigatórios antes de enviar', async () => {
    mount('/usuarios'); await userEvent.click(screen.getByRole('button', { name: 'Novo usuário' }))
    fireEvent.submit(screen.getByRole('button', { name: 'Salvar' }).closest('form')!)
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0)
    expect(requests.some(r => r.method === 'POST')).toBe(false)
  })
})
