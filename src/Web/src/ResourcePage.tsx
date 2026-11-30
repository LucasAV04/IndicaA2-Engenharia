import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { api } from './api'
import { resources, resourceDependencies, type ResourceKey, type Operation } from './resources'
import type { Registro } from './types'
import { ErrorBox, Modal } from './components'
import OperationForm from './OperationForm'
import DadosPixPanel from './DadosPixPanel'
import VistoriaForm from './VistoriaForm'
import PagamentoVistoriaForm from './PagamentoVistoriaForm'
import GerarCobrancaForm from './GerarCobrancaForm'
import { CopiarLinkIndicadora, OrigensIndicacoes } from './JornadaAdminDetalhes'

const proximosPassos: Partial<Record<ResourceKey, { link: string; label: string }>> = {
  indicacoes: { link: '/usuarios', label: 'Consultar os códigos das clientes' },
  vistorias: { link: '/precos-vistoria', label: 'Consultar tabela de preços' },
  'pagamentos-vistoria': { link: '/vistorias', label: 'Consultar vistorias' },
  cashbacks: { link: '/indicacoes', label: 'Consultar indicações' },
  'pagamentos-pix': { link: '/cashbacks', label: 'Consultar cashback' },
}

export default function ResourcePage({ resourceKey }: { resourceKey: ResourceKey }) {
  const resource = resources[resourceKey]
  const proximo = proximosPassos[resourceKey]
  const keys = [resourceKey, ...resourceDependencies[resourceKey]]
  const queries = useQueries({ queries: keys.map(key => ({ queryKey: [key], queryFn: () => api<Registro[]>('/' + key) })) })
  const lists = Object.fromEntries(keys.map((key, i) => [key, queries[i].data || []])) as Record<ResourceKey, Registro[]>
  const query = queries[keys.indexOf(resourceKey)]
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [operation, setOperation] = useState<{ op: Operation; row?: Registro } | null>(null)
  const [pixUser, setPixUser] = useState<Registro | null>(null)
  const [success, setSuccess] = useState(false)
  const aviso = useRef<HTMLDivElement>(null)
  useEffect(() => { if (success) aviso.current?.focus() }, [success])
  const selectorQueries = (operation?.op.fields || []).flatMap(f => f.source ? [queries[keys.indexOf(f.source)]] : [])
  const rows = lists[resourceKey].filter(r => (status === '' || r.status === Number(status)) &&
    resource.columns.some(c => c.value(r, lists).toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'))))
  return <>
    <div className="page-heading"><div><p className="eyebrow">Operação administrativa</p><h1>{resource.title}</h1><p>{resource.description}</p></div>{!['cashbacks', 'pagamentos-pix'].includes(resourceKey) && <button className="primary" onClick={() => setOperation({ op: resource.create })}>{resource.create.label}</button>}</div>
    {success && <div ref={aviso} tabIndex={-1} className="success" role="status">Operação concluída.<button aria-label="Dispensar notificação" onClick={() => setSuccess(false)}>×</button></div>}
    <section className="panel"><div className="filters"><div><label htmlFor="busca">Buscar</label><input id="busca" placeholder="Nome, código ou informação da lista" value={search} onChange={e => setSearch(e.target.value)} /></div><div><label htmlFor="status">Status</label><select id="status" value={status} onChange={e => setStatus(e.target.value)}><option value="">Todos</option>{resource.statuses.map((s, i) => s !== '—' && <option key={i} value={i}>{s}</option>)}</select></div></div>
    {query.isPending ? <p role="status" className="empty">Carregando registros…</p> : query.isError ? <ErrorBox retry={() => void query.refetch()} /> : !rows.length ? <div className="empty"><p>Nenhum registro encontrado.</p>{query.data.length === 0 && <><p>{resource.description}</p>{proximo && <Link to={proximo.link}>{proximo.label}</Link>}</>}</div> : <div className="table-wrap" role="region" aria-label={resource.title + ' — tabela'} tabIndex={0}><table><caption className="sr-only">{resource.title}</caption><thead><tr>{resource.columns.map(c => <th key={c.label}>{c.label}</th>)}<th>Status</th><th>Ações</th></tr></thead><tbody>{rows.map(r => <tr key={r.id}>{resource.columns.map(c => <td key={c.label}>{c.value(r, lists)}</td>)}<td><span className={'badge status-' + r.status}>{resource.statuses[r.status] || 'Estado não reconhecido'}</span></td><td className="actions">{resource.actions.map(a => <button key={a.label} disabled={a.allowed && !a.allowed(r)} onClick={() => setOperation({ op: a, row: r })}>{a.label}</button>)}{resourceKey === 'usuarios' && <button onClick={() => setPixUser(r)}>Dados Pix</button>}</td></tr>)}</tbody></table></div>}
    <p className="table-count">{rows.length} registro(s)</p></section>
    {resourceKey === 'pagamentos-vistoria' && <Link to="/cobrancas-pix-vistoria">Ver cobranças e links de pagamento</Link>}
    {operation && <Modal title={operation.op.label} close={() => setOperation(null)}>{selectorQueries.some(q => q.isError) ? <ErrorBox message="Não foi possível carregar os seletores. Atualize a página." /> : selectorQueries.some(q => q.isPending) ? <p role="status">Carregando seletores…</p> : resourceKey === 'vistorias' && operation.op === resource.create ? <VistoriaForm usuarios={lists.usuarios} done={() => { setOperation(null); setSuccess(true) }} /> : resourceKey === 'pagamentos-vistoria' && operation.op === resource.create ? <PagamentoVistoriaForm vistorias={lists.vistorias} usuarios={lists.usuarios} done={() => { setOperation(null); setSuccess(true) }} /> : resourceKey === 'pagamentos-vistoria' && operation.op.label === 'Gerar cobrança Pix' && operation.row ? <GerarCobrancaForm pagamentoId={operation.row.id} /> : <OperationForm operation={operation.op} row={operation.row} lists={lists} invalidateKeys={resourceKey === 'pagamentos-vistoria' ? [[resourceKey], ['dashboard'], ['cobrancas']] : [[resourceKey], ['dashboard']]} done={() => { setOperation(null); setSuccess(true) }} />}</Modal>}
    {resourceKey === 'indicacoes' && <OrigensIndicacoes />}
    {resourceKey === 'usuarios' && <details className="panel"><summary>Compartilhar links de indicação</summary>{rows.filter(r => r.tipoUsuario === 1 && r.status === 1).map(r => <section key={r.id}><h2>{r.nome}</h2><CopiarLinkIndicadora id={r.id} /></section>)}</details>}
    {pixUser && <DadosPixPanel usuario={pixUser} close={() => setPixUser(null)} />}
  </>
}
