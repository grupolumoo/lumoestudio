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
  'posicionamento', 'manual', 'entregas', 'acessos', 'notas', 'ativo', 'metas', 'concorrentes', 'mlabs_perfil',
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

function normalizarAprovacao(a) {
  if (!a || typeof a !== 'object') return null
  const decisao = ['aprovado', 'ajustar', 'pendente'].includes(a.decisao) ? a.decisao : 'pendente'
  const comentario = String(a.comentario || '').slice(0, 2000)
  if (decisao === 'pendente' && !comentario) return null
  return { decisao, comentario, em: a.em || new Date().toISOString() }
}

export function normalizarBlocos(blocos = []) {
  return (blocos || []).map((b) => ({
    id: b.id || novoId(),
    titulo: b.titulo || 'Cena',
    referencia_id: b.referencia_id || null,
    nota_cliente: b.nota_cliente || '',
    fala: b.fala || '',
    tela: (Array.isArray(b.tela) ? b.tela : b.tela ? [b.tela] : []).map((t) => String(t).trim()).filter(Boolean),
    audio: b.audio || '',
    obs: b.obs || '',
    legenda: b.legenda || '',
    aprovacao: normalizarAprovacao(b.aprovacao),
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
  if (linha.blocos) {
    // A resposta do cliente não pode sumir quando a equipe (ou o Claude) salva as cenas:
    // pra cada cena, fica a aprovação mais recente entre a que veio e a que já está no banco.
    const { data: atual } = await db.from('captacoes').select('blocos').eq('id', id).maybeSingle()
    const antigos = atual?.blocos || []
    const porId = new Map(antigos.map((b) => [b.id, b]))
    const porTitulo = new Map(antigos.map((b) => [semAcento(b.titulo || '').toLowerCase(), b]))
    linha.blocos = normalizarBlocos(linha.blocos).map((b) => {
      const velho = porId.get(b.id) || porTitulo.get(semAcento(b.titulo || '').toLowerCase())
      const a = velho?.aprovacao
      if (a && (!b.aprovacao || String(a.em) > String(b.aprovacao.em))) return { ...b, aprovacao: a }
      return b
    })
  }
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

// ---------------- ENTREGAS (o que já fizemos) ----------------

const CAMPOS_ENTREGA = ['cliente_id', 'titulo', 'tipo', 'mes', 'publicado_em', 'link', 'drive_url', 'thumb_url', 'legenda', 'metricas', 'destaque', 'origem', 'externo_id', 'notas']

function mesDe(data) {
  if (!data) return null
  const d = String(data).slice(0, 7)
  return /^\d{4}-\d{2}$/.test(d) ? d + '-01' : null
}

export async function salvarEntregas(db, lista) {
  const linhas = lista.map((e) => {
    const l = so(e, CAMPOS_ENTREGA)
    l.mes = mesDe(l.mes) || mesDe(l.publicado_em) || null
    l.origem ||= 'manual'
    if (!l.externo_id) l.externo_id = (l.link || l.drive_url || null)
    return l
  })
  const comId = linhas.filter((l) => l.externo_id)
  const semId = linhas.filter((l) => !l.externo_id)
  let n = 0
  if (comId.length) {
    const { data, error } = await db.from('entregas').upsert(comId, { onConflict: 'origem,externo_id' }).select('id')
    erro(error); n += data.length
  }
  if (semId.length) {
    const { data, error } = await db.from('entregas').insert(semId).select('id')
    erro(error); n += data.length
  }
  return { salvas: n }
}

export async function listarEntregas(db, { cliente_id, mes, limite = 120 } = {}) {
  let q = db.from('entregas').select('*').order('publicado_em', { ascending: false, nullsFirst: false }).order('criado_em', { ascending: false }).limit(limite)
  if (cliente_id) q = q.eq('cliente_id', cliente_id)
  if (mes) q = q.eq('mes', mesDe(mes))
  const { data, error } = await q
  erro(error)
  return data || []
}

// ---------------- CARROSSÉIS ----------------

function idCurto() { return Math.random().toString(36).slice(2, 10) }

export function normalizarSlides(slides = []) {
  return (slides || []).map((s) => ({
    id: s.id || idCurto(),
    layout: s.layout || 'texto',
    titulo: s.titulo || '',
    texto: s.texto || '',
    itens: Array.isArray(s.itens) ? s.itens : [],
    numero: s.numero || '',
    imagem: s.imagem || '',
    fundo: s.fundo || 'auto',
  }))
}

export async function salvarCarrossel(db, dados) {
  const l = so(dados, ['cliente_id', 'titulo', 'formato', 'status', 'legenda', 'slides', 'estilo', 'referencia_id'])
  if (l.slides) l.slides = normalizarSlides(l.slides)
  l.atualizado_em = new Date().toISOString()
  if (dados.id) {
    const { data, error } = await db.from('carrosseis').update(l).eq('id', dados.id).select().single()
    erro(error); return data
  }
  const { data, error } = await db.from('carrosseis').insert(l).select().single()
  erro(error); return data
}

export async function obterCarrossel(db, id) {
  const { data, error } = await db.from('carrosseis').select('*, cliente:clientes(*)').eq('id', id).maybeSingle()
  erro(error); return data
}

export async function listarCarrosseis(db, { cliente_id } = {}) {
  let q = db.from('carrosseis').select('id,titulo,status,formato,slides,atualizado_em,cliente:clientes(id,nome,cor)').order('atualizado_em', { ascending: false })
  if (cliente_id) q = q.eq('cliente_id', cliente_id)
  const { data, error } = await q
  erro(error); return data || []
}

// ---------------- CALENDÁRIO ----------------

const CAMPOS_CAL = ['cliente_id', 'data', 'titulo', 'formato', 'status', 'descricao', 'referencia_id', 'captacao_id', 'carrossel_id', 'trend_id']

export async function salvarCalendario(db, itens) {
  const out = []
  for (const it of itens) {
    const l = so(it, CAMPOS_CAL)
    if (it.id) {
      const { data, error } = await db.from('calendario').update(l).eq('id', it.id).select().single()
      erro(error); out.push(data)
    } else {
      const { data, error } = await db.from('calendario').insert(l).select().single()
      erro(error); out.push(data)
    }
  }
  return out
}

export async function listarCalendario(db, { de, ate, cliente_id } = {}) {
  let q = db.from('calendario').select('*, cliente:clientes(id,nome,cor)').order('data')
  if (de) q = q.gte('data', de)
  if (ate) q = q.lte('data', ate)
  if (cliente_id) q = q.eq('cliente_id', cliente_id)
  const { data, error } = await q
  erro(error); return data || []
}

// Quanto falta pra bater a meta do contrato no mês
export async function progressoMes(db, mes) {
  const ini = mesDe(mes) || new Date().toISOString().slice(0, 7) + '-01'
  const d = new Date(ini + 'T12:00:00'); d.setMonth(d.getMonth() + 1); d.setDate(0)
  const fim = d.toISOString().slice(0, 10)
  const [{ data: clientes }, { data: itens }, { data: ents }] = await Promise.all([
    db.from('clientes').select('id,nome,cor,metas').eq('ativo', true).order('nome'),
    db.from('calendario').select('cliente_id,formato,status').gte('data', ini).lte('data', fim),
    db.from('entregas').select('cliente_id,tipo').eq('mes', ini),
  ])
  const grupo0 = (f) => (['reels', 'video', 'short'].includes(f) ? 'videos' : f === 'carrossel' ? 'carrosseis' : f === 'story' ? 'stories' : 'posts')
  return (clientes || []).map((c) => {
    // carrossel conta como post quando o contrato não separa meta de carrossel
    const grupo = (f) => { const g = grupo0(f); return g === 'carrosseis' && !c.metas?.carrosseis ? 'posts' : g }
    const meus = (itens || []).filter((i) => i.cliente_id === c.id)
    const feito = {}, planejado = {}, publicado = {}
    for (const i of meus) {
      const g = grupo(i.formato)
      planejado[g] = (planejado[g] || 0) + 1
      if (i.status === 'publicado' || i.status === 'aprovado') feito[g] = (feito[g] || 0) + 1
    }
    // o que já foi ao ar (entregas importadas do mLabs/Drive) também conta como feito
    for (const e of (ents || []).filter((e) => e.cliente_id === c.id)) {
      const g = grupo(e.tipo)
      publicado[g] = (publicado[g] || 0) + 1
    }
    for (const g of Object.keys(publicado)) feito[g] = Math.max(feito[g] || 0, publicado[g])
    return { ...c, planejado, feito, total: meus.length }
  })
}
