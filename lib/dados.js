// Camada de dados única: as telas e o MCP usam as mesmas funções.
// `db` é um cliente Supabase (da sessão da equipe ou o admin).
import { buscarMeta } from './meta'
import { detectarPlataforma, detectarTipo, limparUrl, listaDeTexto, semAcento, slugify, hojeISO } from './util'

function erro(e) {
  if (e) throw new Error(e.message || String(e))
}

const CAMPOS_REF = [
  'url', 'plataforma', 'tipo', 'status', 'titulo', 'autor', 'thumb_url', 'midia_url', 'nota', 'salvo_por',
  'resumo', 'gancho', 'por_que_funciona', 'formato', 'estilo_camera', 'duracao_seg', 'trilha', 'transcricao',
  'nichos', 'tags', 'viabilidade', 'viabilidade_motivo', 'receita', 'clientes_match', 'favorita',
]
const CAMPOS_CLIENTE = [
  'nome', 'slug', 'nicho', 'cidade', 'instagram', 'site', 'drive_url', 'cor', 'tom_de_voz', 'publico',
  'posicionamento', 'manual', 'entregas', 'acessos', 'notas', 'ativo',
]

function so(obj, campos) {
  const out = {}
  for (const c of campos) if (obj[c] !== undefined) out[c] = obj[c]
  return out
}

// ---------------- REFERÊNCIAS ----------------

export async function salvarLinks(db, { links, nota, salvo_por, buscar_meta = true }) {
  const criadas = []
  const repetidas = []
  for (const bruto of links) {
    const url = limparUrl(bruto)
    const { data: existe } = await db.from('referencias').select('id,titulo,status').eq('url', url).maybeSingle()
    if (existe) { repetidas.push(existe); continue }
    const meta = buscar_meta ? await buscarMeta(url) : {}
    const { data, error } = await db.from('referencias').insert({
      url,
      plataforma: detectarPlataforma(url),
      tipo: detectarTipo(url),
      titulo: meta.titulo || null,
      autor: meta.autor || null,
      thumb_url: meta.thumb_url || null,
      nota: nota || null,
      salvo_por: salvo_por || null,
      status: 'caixa',
    }).select('id,url,plataforma,tipo,titulo').single()
    erro(error)
    criadas.push(data)
  }
  return { criadas, repetidas }
}

export async function criarRef(db, dados) {
  const linha = so(dados, CAMPOS_REF)
  if (linha.url) {
    linha.url = limparUrl(linha.url)
    linha.plataforma ||= detectarPlataforma(linha.url)
    linha.tipo ||= detectarTipo(linha.url)
  }
  if (linha.tags) linha.tags = listaDeTexto(linha.tags)
  if (linha.nichos) linha.nichos = listaDeTexto(linha.nichos)
  linha.status ||= 'caixa'
  const { data, error } = await db.from('referencias').insert(linha).select().single()
  erro(error)
  return data
}

export async function atualizarRef(db, id, dados) {
  const linha = so(dados, CAMPOS_REF)
  if (linha.tags) linha.tags = listaDeTexto(linha.tags)
  if (linha.nichos) linha.nichos = listaDeTexto(linha.nichos)
  if (dados.marcar_processada) { linha.status = 'processada'; linha.processado_em = new Date().toISOString() }
  const { data, error } = await db.from('referencias').update(linha).eq('id', id).select().single()
  erro(error)
  return data
}

export async function obterRef(db, id) {
  const { data, error } = await db.from('referencias').select('*').eq('id', id).maybeSingle()
  erro(error)
  return data
}

export async function apagarRef(db, id) {
  const { error } = await db.from('referencias').delete().eq('id', id)
  erro(error)
}

const COLS_LISTA = 'id,url,plataforma,tipo,status,titulo,autor,thumb_url,midia_url,nota,resumo,gancho,formato,tags,nichos,viabilidade,clientes_match,favorita,criado_em'

export async function buscarRefs(db, f = {}) {
  let q = db.from('referencias').select(f.completo ? '*' : COLS_LISTA, { count: 'exact' })
  if (f.status) q = q.eq('status', f.status)
  else if (!f.incluir_arquivadas) q = q.neq('status', 'arquivada')
  if (f.plataforma) q = q.eq('plataforma', f.plataforma)
  if (f.tipo) q = q.eq('tipo', f.tipo)
  if (f.viabilidade) q = q.eq('viabilidade', f.viabilidade)
  if (f.favorita) q = q.eq('favorita', true)
  const tags = listaDeTexto(f.tags)
  if (tags.length) q = q.overlaps('tags', tags)
  const nichos = listaDeTexto(f.nichos)
  if (nichos.length) q = q.overlaps('nichos', nichos)
  if (f.cliente_id) q = q.contains('clientes_match', JSON.stringify([{ cliente_id: f.cliente_id }]))
  if (f.q && f.q.trim()) q = q.textSearch('busca', semAcento(f.q.trim()), { config: 'portuguese', type: 'websearch' })
  q = q.order(f.ordem === 'antigas' ? 'criado_em' : 'criado_em', { ascending: f.ordem === 'antigas' })
  const limite = Math.min(Number(f.limite) || 60, 200)
  const pagina = Math.max(Number(f.pagina) || 1, 1)
  q = q.range((pagina - 1) * limite, pagina * limite - 1)
  const { data, error, count } = await q
  erro(error)
  let lista = data || []
  if (f.cliente_id) {
    lista = lista
      .map((r) => ({ ...r, _match: (r.clientes_match || []).find((m) => m.cliente_id === f.cliente_id) }))
      .sort((a, b) => (b._match?.nota || 0) - (a._match?.nota || 0))
  }
  return { refs: lista, total: count || 0 }
}

export async function contar(db) {
  const conta = async (t, fn) => {
    let q = db.from(t).select('id', { count: 'exact', head: true })
    if (fn) q = fn(q)
    const { count } = await q
    return count || 0
  }
  const [caixa, refs, clientes, boards, trends] = await Promise.all([
    conta('referencias', (q) => q.eq('status', 'caixa')),
    conta('referencias', (q) => q.eq('status', 'processada')),
    conta('clientes', (q) => q.eq('ativo', true)),
    conta('boards', (q) => q.eq('status', 'enviado')),
    conta('trends', (q) => q.or(`valida_ate.is.null,valida_ate.gte.${hojeISO()}`)),
  ])
  return { caixa, refs, clientes, boards_aguardando: boards, trends_ativas: trends }
}

// ---------------- CLIENTES ----------------

export async function listarClientes(db, { incluir_inativos = false } = {}) {
  let q = db.from('clientes').select('id,nome,slug,nicho,cidade,instagram,cor,ativo').order('nome')
  if (!incluir_inativos) q = q.eq('ativo', true)
  const { data, error } = await q
  erro(error)
  return data || []
}

export async function obterCliente(db, idOuSlug) {
  const col = /^[0-9a-f-]{36}$/i.test(idOuSlug) ? 'id' : 'slug'
  const { data, error } = await db.from('clientes').select('*').eq(col, idOuSlug).maybeSingle()
  erro(error)
  return data
}

export async function salvarCliente(db, dados) {
  const linha = so(dados, CAMPOS_CLIENTE)
  if (linha.nome && !linha.slug && !dados.id) linha.slug = slugify(linha.nome)
  if (dados.id) {
    linha.atualizado_em = new Date().toISOString()
    const { data, error } = await db.from('clientes').update(linha).eq('id', dados.id).select().single()
    erro(error)
    return data
  }
  const { data, error } = await db.from('clientes').insert(linha).select().single()
  erro(error)
  return data
}

// ---------------- BOARDS ----------------

export async function criarBoard(db, { titulo, cliente_id, descricao, ref_ids = [], notas = {} }) {
  const { data: board, error } = await db.from('boards').insert({ titulo, cliente_id: cliente_id || null, descricao: descricao || null }).select().single()
  erro(error)
  if (ref_ids.length) await adicionarAoBoard(db, board.id, ref_ids, notas)
  return board
}

export async function adicionarAoBoard(db, board_id, ref_ids, notas = {}) {
  const { data: atuais } = await db.from('board_itens').select('ordem').eq('board_id', board_id).order('ordem', { ascending: false }).limit(1)
  let ordem = (atuais?.[0]?.ordem ?? -1) + 1
  const linhas = ref_ids.map((id) => ({ board_id, referencia_id: id, ordem: ordem++, nota_lumo: notas[id] || null }))
  const { error } = await db.from('board_itens').upsert(linhas, { onConflict: 'board_id,referencia_id', ignoreDuplicates: true })
  erro(error)
}

export async function obterBoard(db, { id, token }) {
  let q = db.from('boards').select('*, cliente:clientes(id,nome,cor,instagram)')
  q = id ? q.eq('id', id) : q.eq('token', token)
  const { data: board, error } = await q.maybeSingle()
  erro(error)
  if (!board) return null
  const { data: itens, error: e2 } = await db
    .from('board_itens')
    .select('*, ref:referencias(id,url,plataforma,tipo,titulo,autor,thumb_url,midia_url,resumo,gancho,formato)')
    .eq('board_id', board.id)
    .order('ordem')
  erro(e2)
  return { ...board, itens: itens || [] }
}

export async function listarBoards(db, { cliente_id } = {}) {
  let q = db.from('boards').select('id,titulo,status,token,criado_em,respondido_em,cliente:clientes(id,nome,cor), board_itens(count)').order('criado_em', { ascending: false })
  if (cliente_id) q = q.eq('cliente_id', cliente_id)
  const { data, error } = await q
  erro(error)
  return data || []
}

// ---------------- CAPTAÇÕES ----------------

function novoId() {
  return Math.random().toString(36).slice(2, 10)
}

export function normalizarBlocos(blocos = []) {
  return (blocos || []).map((b) => ({
    id: b.id || novoId(),
    titulo: b.titulo || 'Cena',
    referencia_id: b.referencia_id || null,
    fala: b.fala || '',
    obs: b.obs || '',
    takes: (b.takes || []).map((t) => ({
      id: t.id || novoId(),
      descricao: t.descricao || '',
      enquadramento: t.enquadramento || '',
      duracao_seg: t.duracao_seg ?? null,
      feito: !!t.feito,
    })),
  }))
}

export async function criarCaptacao(db, dados) {
  const linha = {
    titulo: dados.titulo,
    cliente_id: dados.cliente_id || null,
    data: dados.data || null,
    local: dados.local || null,
    objetivo: dados.objetivo || null,
    notas: dados.notas || null,
    checklist: (dados.checklist || []).map((c) => (typeof c === 'string' ? { item: c, feito: false } : { item: c.item, feito: !!c.feito })),
    blocos: normalizarBlocos(dados.blocos),
  }
  const { data, error } = await db.from('captacoes').insert(linha).select().single()
  erro(error)
  return data
}

export async function atualizarCaptacao(db, id, dados) {
  const linha = so(dados, ['titulo', 'cliente_id', 'data', 'local', 'status', 'objetivo', 'notas', 'checklist', 'blocos'])
  if (linha.blocos) linha.blocos = normalizarBlocos(linha.blocos)
  const { data, error } = await db.from('captacoes').update(linha).eq('id', id).select().single()
  erro(error)
  return data
}

export async function obterCaptacao(db, id) {
  const { data, error } = await db.from('captacoes').select('*, cliente:clientes(id,nome,cor)').eq('id', id).maybeSingle()
  erro(error)
  return data
}

export async function listarCaptacoes(db, { cliente_id } = {}) {
  let q = db.from('captacoes').select('id,titulo,data,local,status,blocos,cliente:clientes(id,nome,cor)').order('data', { ascending: false, nullsFirst: true })
  if (cliente_id) q = q.eq('cliente_id', cliente_id)
  const { data, error } = await q
  erro(error)
  return data || []
}

// ---------------- TRENDS ----------------

export async function salvarTrend(db, dados) {
  const linha = so(dados, ['titulo', 'descricao', 'como_usar', 'plataforma', 'tipo', 'url', 'nichos', 'forca', 'valida_ate', 'fonte'])
  if (linha.nichos) linha.nichos = listaDeTexto(linha.nichos)
  if (dados.id) {
    const { data, error } = await db.from('trends').update(linha).eq('id', dados.id).select().single()
    erro(error)
    return data
  }
  const { data, error } = await db.from('trends').insert(linha).select().single()
  erro(error)
  return data
}

export async function listarTrends(db, { ativas = true, nicho } = {}) {
  let q = db.from('trends').select('*').order('forca', { ascending: false }).order('criado_em', { ascending: false })
  if (ativas) q = q.or(`valida_ate.is.null,valida_ate.gte.${hojeISO()}`)
  else q = q.lt('valida_ate', hojeISO())
  if (nicho) q = q.overlaps('nichos', listaDeTexto(nicho))
  const { data, error } = await q.limit(200)
  erro(error)
  return data || []
}
