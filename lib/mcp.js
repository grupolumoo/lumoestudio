// Servidor MCP do Lumo Estúdio (Streamable HTTP, sem estado, respostas JSON).
// O Claude conecta aqui como "conector personalizado" e usa o plano de vocês, sem custo de API.
import { supabaseAdmin } from './supabase/admin'
import * as D from './dados'
import { siteUrl } from './util'

const VERSAO_PROTOCOLO = '2025-06-18'

const GUIA = `
# Como trabalhar no Lumo Estúdio

O Lumo Estúdio é o sistema criativo da agência Lumo (Balneário Camboriú/SC): clientes, banco de referências,
boards de aprovação, captações e radar de trends. Escreva sempre em português do Brasil, direto e prático.

## Processar a caixa de entrada (pedido mais comum)
1. Chame clientes_listar e, se ainda não tiver o contexto, cliente_obter dos clientes ativos (nicho, tom, público, manual).
2. Chame caixa_listar. Para cada ref:
   - Abra o link (WebFetch/navegador). Instagram e TikTok costumam esconder o vídeo: use legenda, título, comentários visíveis,
     a miniatura e, se o conector vidIQ estiver disponível, a análise de Reels/vídeo dele. YouTube: use a transcrição.
     Se a equipe subiu o vídeo (midia_url), use-o. Nunca invente o que não viu: diga "não deu pra assistir" no resumo.
   - Chame ref_processar com: titulo curto e claro, resumo (2-3 frases), gancho (a frase/ação dos 3 primeiros segundos),
     por_que_funciona, formato (ex.: "POV", "talking head + b-roll", "antes e depois", "lista", "tutorial", "trend de áudio"),
     estilo_camera, duracao_seg, trilha, tipo, nichos, tags (minúsculas, sem #, 4 a 8),
     viabilidade + viabilidade_motivo, receita e clientes_match.
3. No final, responda com um resumo: quantas processou, as 3 melhores e pra quem.

## Viabilidade (a Lumo grava com equipe enxuta)
- facil: 1 pessoa, celular ou câmera simples, até ~1h, sem locação especial.
- media: precisa planejar: mais de uma pessoa, props, luz, edição mais trabalhada, locação do cliente.
- dificil: produção pesada: atores, drone, locação externa complexa, efeitos/3D, equipe grande.

## Receita de gravação (campo receita)
{ "takes": [{"ordem":1,"descricao":"o que filmar","enquadramento":"close / plano médio / POV / top-down","duracao_seg":3}],
  "equipamento": ["celular","tripé","lapela"], "props": [], "pessoas": "1 apresentador", "locacao": "estúdio do cliente",
  "tempo_estimado_min": 40 }
Descreva os takes de um jeito que alguém consiga reproduzir no set sem ver a ref original.

## Encaixe com clientes (campo clientes_match)
Lista [{ "cliente_id": "...", "nota": 0-10, "motivo": "uma frase: como adaptaria pra esse cliente" }].
Inclua só clientes com nota >= 5. 9-10 = encaixa perfeito no nicho e no tom; 7-8 = adapta fácil; 5-6 = dá com ajuste.
Respeite o "não fazer" do manual de cada cliente.

## Boards e captações
- Board: escolha refs, escreva em nota_lumo como a Lumo faria pra aquele cliente (é o que o cliente lê). Devolva o link público.
- Captação: cada bloco = uma cena/vídeo, com fala (roteiro falado), obs e takes na ordem de gravação.
  Agrupe takes no mesmo cenário pra economizar tempo de set. Inclua um checklist de equipamentos.

## Radar de trends
Salve cada trend com tipo (audio|formato|tema|noticia|meme), como_usar (prático, pros nichos da Lumo), nichos,
forca (1-5), valida_ate (áudio: ~2 semanas; formato: ~1-2 meses; tema sazonal: até a data) e fonte.
Antes de salvar, chame trends_listar pra não duplicar.
`.trim()

const S = (props, req = []) => ({ type: 'object', properties: props, required: req, additionalProperties: false })
const str = (d) => ({ type: 'string', description: d })
const int = (d) => ({ type: 'integer', description: d })
const arr = (d, items = { type: 'string' }) => ({ type: 'array', items, description: d })
const bool = (d) => ({ type: 'boolean', description: d })

const RECEITA = {
  type: 'object',
  description: 'Receita de gravação',
  properties: {
    takes: arr('Takes na ordem', S({ ordem: int(''), descricao: str(''), enquadramento: str(''), duracao_seg: int('') }, ['descricao'])),
    equipamento: arr('Equipamentos'),
    props: arr('Objetos de cena'),
    pessoas: str('Quem aparece / quantas pessoas'),
    locacao: str('Onde grava'),
    tempo_estimado_min: int('Tempo de set estimado em minutos'),
  },
}
const MATCH = arr('Encaixe com clientes (só nota >= 5)', S({ cliente_id: str('id do cliente'), nota: int('0 a 10'), motivo: str('como adaptaria') }, ['cliente_id', 'nota', 'motivo']))
const CAMPOS_REF = {
  titulo: str('Título curto'), resumo: str('2-3 frases'), gancho: str('Gancho dos primeiros segundos'), por_que_funciona: str(''),
  formato: str('Estrutura: POV, talking head, antes e depois…'), estilo_camera: str(''), duracao_seg: int('Duração em segundos'),
  trilha: str('Áudio/trilha usada'), transcricao: str('Transcrição ou texto da legenda'),
  tipo: { type: 'string', enum: ['reels', 'carrossel', 'post', 'story', 'video', 'short', 'anuncio', 'pin', 'projeto', 'outro'] },
  plataforma: { type: 'string', enum: ['instagram', 'tiktok', 'youtube', 'pinterest', 'behance', 'facebook', 'threads', 'outro'] },
  nichos: arr('Nichos onde funciona'), tags: arr('Tags minúsculas sem #'),
  viabilidade: { type: 'string', enum: ['facil', 'media', 'dificil'] }, viabilidade_motivo: str('O que precisa pra gravar'),
  receita: RECEITA, clientes_match: MATCH, thumb_url: str('URL da capa'), autor: str('Perfil/autor original'),
}
const BLOCO = S({
  titulo: str('Nome da cena/vídeo'), referencia_id: str('id da ref (opcional)'), fala: str('Roteiro falado'), obs: str('Luz, figurino, props'),
  takes: arr('Takes', S({ descricao: str(''), enquadramento: str(''), duracao_seg: int('') }, ['descricao'])),
}, ['titulo'])

const linkBoard = (b) => `${siteUrl()}/b/${b.token}`

const FERRAMENTAS = [
  {
    name: 'guia', description: 'Regras de como processar refs, dar nota de encaixe, montar boards, captações e radar. Leia antes de processar.',
    inputSchema: S({}), annotations: { readOnlyHint: true },
    run: async () => GUIA,
  },
  {
    name: 'estudio_painel', description: 'Números do Estúdio: caixa de entrada, refs prontas, clientes ativos, boards aguardando, trends.',
    inputSchema: S({}), annotations: { readOnlyHint: true },
    run: async (db) => D.contar(db),
  },
  {
    name: 'caixa_listar', description: 'Lista as refs na caixa de entrada esperando análise (mais antigas primeiro).',
    inputSchema: S({ limite: int('Padrão 20, máx. 100') }), annotations: { readOnlyHint: true },
    run: async (db, a) => {
      const { refs, total } = await D.buscarRefs(db, { status: 'caixa', limite: a.limite || 20, ordem: 'antigas', completo: true })
      return { total, refs: refs.map((r) => ({ id: r.id, url: r.url, plataforma: r.plataforma, tipo: r.tipo, titulo: r.titulo, autor: r.autor, nota_de_quem_salvou: r.nota, salvo_por: r.salvo_por, thumb_url: r.thumb_url, midia_url: r.midia_url })) }
    },
  },
  {
    name: 'refs_salvar_links', description: 'Salva um ou mais links na caixa de entrada (ignora repetidos).',
    inputSchema: S({ links: arr('URLs'), nota: str('Por que salvou (opcional)') }, ['links']),
    run: async (db, a) => D.salvarLinks(db, { links: a.links, nota: a.nota, salvo_por: 'claude' }),
  },
  {
    name: 'ref_processar', description: 'Grava a análise completa de uma ref e marca como pronta (sai da caixa).',
    inputSchema: S({ id: str('id da ref'), ...CAMPOS_REF }, ['id', 'resumo', 'viabilidade']),
    run: async (db, a) => {
      const { id, ...resto } = a
      const r = await D.atualizarRef(db, id, { ...resto, marcar_processada: true })
      return { ok: true, id: r.id, titulo: r.titulo, link: `${siteUrl()}/refs/${r.id}` }
    },
  },
  {
    name: 'ref_atualizar', description: 'Atualiza campos de uma ref (sem mudar o status). Use status="arquivada" pra descartar.',
    inputSchema: S({ id: str(''), ...CAMPOS_REF, status: { type: 'string', enum: ['caixa', 'processada', 'arquivada'] }, favorita: bool(''), nota: str('') }, ['id']),
    run: async (db, a) => {
      const { id, ...resto } = a
      const r = await D.atualizarRef(db, id, resto)
      return { ok: true, id: r.id, status: r.status }
    },
  },
  {
    name: 'ref_obter', description: 'Todos os dados de uma ref.',
    inputSchema: S({ id: str('') }, ['id']), annotations: { readOnlyHint: true },
    run: async (db, a) => D.obterRef(db, a.id),
  },
  {
    name: 'refs_buscar', description: 'Busca no banco de refs por texto (ideia, gancho, tag, nicho) e filtros. Com cliente_id, ordena pela nota de encaixe.',
    inputSchema: S({
      q: str('Busca livre, ex.: "gancho de erro pilates"'), cliente_id: str(''), plataforma: str(''), tipo: str(''),
      viabilidade: { type: 'string', enum: ['facil', 'media', 'dificil'] }, tags: arr(''), nichos: arr(''),
      status: { type: 'string', enum: ['caixa', 'processada', 'arquivada'] }, favorita: bool(''), limite: int('Padrão 30'),
    }), annotations: { readOnlyHint: true },
    run: async (db, a) => {
      const { refs, total } = await D.buscarRefs(db, { ...a, limite: a.limite || 30 })
      return { total, refs: refs.map((r) => ({ id: r.id, url: r.url, titulo: r.titulo, tipo: r.tipo, plataforma: r.plataforma, gancho: r.gancho, resumo: r.resumo, formato: r.formato, viabilidade: r.viabilidade, tags: r.tags, status: r.status, favorita: r.favorita, encaixe: r._match || undefined })) }
    },
  },
  {
    name: 'clientes_listar', description: 'Lista os clientes (id, nome, nicho, cidade, instagram).',
    inputSchema: S({ incluir_inativos: bool('') }), annotations: { readOnlyHint: true },
    run: async (db, a) => D.listarClientes(db, a),
  },
  {
    name: 'cliente_obter', description: 'Ficha completa do cliente + refs que mais combinam, boards e captações.',
    inputSchema: S({ id_ou_slug: str('id ou slug') }, ['id_ou_slug']), annotations: { readOnlyHint: true },
    run: async (db, a) => {
      const c = await D.obterCliente(db, a.id_ou_slug)
      if (!c) return { erro: 'Cliente não encontrado' }
      const [{ refs }, boards, captacoes] = await Promise.all([
        D.buscarRefs(db, { cliente_id: c.id, limite: 15 }), D.listarBoards(db, { cliente_id: c.id }), D.listarCaptacoes(db, { cliente_id: c.id }),
      ])
      return {
        ...c, link: `${siteUrl()}/clientes/${c.id}`,
        top_refs: refs.map((r) => ({ id: r.id, titulo: r.titulo, nota: r._match?.nota, motivo: r._match?.motivo })),
        boards: boards.map((b) => ({ id: b.id, titulo: b.titulo, status: b.status })),
        captacoes: captacoes.map((k) => ({ id: k.id, titulo: k.titulo, data: k.data, status: k.status })),
      }
    },
  },
  {
    name: 'cliente_salvar', description: 'Cria (sem id) ou atualiza (com id) um cliente. Não grave senhas em "acessos".',
    inputSchema: S({
      id: str('Só pra atualizar'), nome: str(''), nicho: str(''), cidade: str(''), instagram: str('@usuario'), site: str(''), drive_url: str(''),
      cor: str('Hex'), tom_de_voz: str(''), publico: str(''), posicionamento: str(''), entregas: str(''), acessos: str(''), notas: str(''), ativo: bool(''),
      manual: S({ cores: arr(''), fontes: arr(''), regras: str(''), nao_fazer: str('') }),
    }),
    run: async (db, a) => {
      if (!a.id && !a.nome) return { erro: 'Pra criar, mande o nome.' }
      const c = await D.salvarCliente(db, a)
      return { ok: true, id: c.id, nome: c.nome, link: `${siteUrl()}/clientes/${c.id}` }
    },
  },
  {
    name: 'board_criar', description: 'Cria um board de aprovação com refs e a nota de como a Lumo faria. Devolve o link público pro cliente.',
    inputSchema: S({ titulo: str(''), cliente_id: str(''), descricao: str('Mensagem pro cliente'), itens: arr('Refs', S({ ref_id: str(''), nota_lumo: str('Como faríamos pra esse cliente') }, ['ref_id'])) }, ['titulo', 'itens']),
    run: async (db, a) => {
      const notas = Object.fromEntries(a.itens.map((i) => [i.ref_id, i.nota_lumo]))
      const b = await D.criarBoard(db, { titulo: a.titulo, cliente_id: a.cliente_id, descricao: a.descricao, ref_ids: a.itens.map((i) => i.ref_id), notas })
      return { ok: true, id: b.id, link_cliente: linkBoard(b), link_equipe: `${siteUrl()}/boards/${b.id}` }
    },
  },
  {
    name: 'board_obter', description: 'Board com as respostas do cliente (aprovado/reprovado + comentários).',
    inputSchema: S({ id: str('') }, ['id']), annotations: { readOnlyHint: true },
    run: async (db, a) => {
      const b = await D.obterBoard(db, { id: a.id })
      if (!b) return { erro: 'Board não encontrado' }
      return { ...b, link_cliente: linkBoard(b) }
    },
  },
  {
    name: 'boards_listar', description: 'Lista boards (opcional: de um cliente).',
    inputSchema: S({ cliente_id: str('') }), annotations: { readOnlyHint: true },
    run: async (db, a) => (await D.listarBoards(db, a)).map((b) => ({ id: b.id, titulo: b.titulo, status: b.status, cliente: b.cliente?.nome, refs: b.board_itens?.[0]?.count || 0, link_cliente: linkBoard(b) })),
  },
  {
    name: 'captacao_criar', description: 'Cria uma captação (roteiro do dia de gravação) com cenas e takes.',
    inputSchema: S({ titulo: str(''), cliente_id: str(''), data: str('AAAA-MM-DD'), local: str(''), objetivo: str(''), checklist: arr('Itens do checklist'), blocos: arr('Cenas', BLOCO), notas: str('') }, ['titulo']),
    run: async (db, a) => {
      const c = await D.criarCaptacao(db, a)
      return { ok: true, id: c.id, link: `${siteUrl()}/captacao/${c.id}` }
    },
  },
  {
    name: 'captacao_obter', description: 'Dados de uma captação.',
    inputSchema: S({ id: str('') }, ['id']), annotations: { readOnlyHint: true },
    run: async (db, a) => D.obterCaptacao(db, a.id),
  },
  {
    name: 'captacao_atualizar', description: 'Atualiza uma captação. "blocos" substitui todas as cenas.',
    inputSchema: S({ id: str(''), titulo: str(''), cliente_id: str(''), data: str(''), local: str(''), objetivo: str(''), status: { type: 'string', enum: ['planejada', 'gravando', 'concluida'] }, checklist: arr('', S({ item: str(''), feito: bool('') }, ['item'])), blocos: arr('', BLOCO), notas: str('') }, ['id']),
    run: async (db, a) => {
      const { id, ...resto } = a
      const c = await D.atualizarCaptacao(db, id, resto)
      return { ok: true, id: c.id, link: `${siteUrl()}/captacao/${c.id}` }
    },
  },
  {
    name: 'captacoes_listar', description: 'Lista captações (opcional: de um cliente).',
    inputSchema: S({ cliente_id: str('') }), annotations: { readOnlyHint: true },
    run: async (db, a) => (await D.listarCaptacoes(db, a)).map((k) => ({ id: k.id, titulo: k.titulo, data: k.data, status: k.status, cliente: k.cliente?.nome, cenas: (k.blocos || []).length })),
  },
  {
    name: 'trend_salvar', description: 'Salva (ou atualiza, com id) uma trend no radar.',
    inputSchema: S({ id: str(''), titulo: str(''), descricao: str(''), como_usar: str(''), plataforma: str(''), tipo: { type: 'string', enum: ['audio', 'formato', 'tema', 'noticia', 'meme'] }, url: str(''), nichos: arr(''), forca: int('1 a 5'), valida_ate: str('AAAA-MM-DD'), fonte: str('') }, ['titulo', 'tipo']),
    run: async (db, a) => {
      const t = await D.salvarTrend(db, a)
      return { ok: true, id: t.id }
    },
  },
  {
    name: 'trends_listar', description: 'Trends ativas do radar (ou vencidas).',
    inputSchema: S({ vencidas: bool(''), nicho: str('') }), annotations: { readOnlyHint: true },
    run: async (db, a) => D.listarTrends(db, { ativas: !a.vencidas, nicho: a.nicho }),
  },
]

const POR_NOME = Object.fromEntries(FERRAMENTAS.map((f) => [f.name, f]))

function resposta(id, result) {
  return { jsonrpc: '2.0', id, result }
}
function falha(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } }
}

async function tratar(msg) {
  const { id, method, params = {} } = msg || {}
  if (!method) return falha(id, -32600, 'Requisição inválida')
  const notificacao = id === undefined || id === null
  if (method.startsWith('notifications/')) return null
  switch (method) {
    case 'initialize':
      return resposta(id, {
        protocolVersion: params.protocolVersion || VERSAO_PROTOCOLO,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'lumo-estudio', title: 'Lumo Estúdio', version: '1.0.0' },
        instructions: 'Sistema criativo da agência Lumo. Antes de processar refs, montar boards ou captações, chame a ferramenta "guia".',
      })
    case 'ping':
      return resposta(id, {})
    case 'tools/list':
      return resposta(id, { tools: FERRAMENTAS.map(({ run, ...f }) => f) })
    case 'tools/call': {
      const f = POR_NOME[params.name]
      if (!f) return falha(id, -32602, `Ferramenta desconhecida: ${params.name}`)
      try {
        const out = await f.run(supabaseAdmin(), params.arguments || {})
        const texto = typeof out === 'string' ? out : JSON.stringify(out, null, 1)
        return resposta(id, { content: [{ type: 'text', text: texto }], isError: false })
      } catch (e) {
        return resposta(id, { content: [{ type: 'text', text: 'Erro: ' + (e.message || String(e)) }], isError: true })
      }
    }
    default:
      return notificacao ? null : falha(id, -32601, `Método não suportado: ${method}`)
  }
}

function tokenValido(token) {
  const certo = process.env.MCP_TOKEN || ''
  if (!certo || certo.length < 16 || !token || token.length !== certo.length) return false
  let dif = 0
  for (let i = 0; i < certo.length; i++) dif |= certo.charCodeAt(i) ^ token.charCodeAt(i)
  return dif === 0
}

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, GET, OPTIONS, DELETE' }

export async function handleMcp(req, tokenDaUrl) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  const auth = req.headers.get('authorization') || ''
  const token = tokenDaUrl || (auth.startsWith('Bearer ') ? auth.slice(7).trim() : '')
  if (!tokenValido(token)) return Response.json(falha(null, -32001, 'Não autorizado'), { status: 401, headers: CORS })
  if (req.method === 'GET') return new Response('Use POST', { status: 405, headers: { ...CORS, allow: 'POST' } })
  if (req.method === 'DELETE') return new Response(null, { status: 204, headers: CORS })
  let corpo
  try { corpo = await req.json() } catch { return Response.json(falha(null, -32700, 'JSON inválido'), { status: 400, headers: CORS }) }
  if (Array.isArray(corpo)) {
    const saidas = (await Promise.all(corpo.map(tratar))).filter(Boolean)
    return saidas.length ? Response.json(saidas, { headers: CORS }) : new Response(null, { status: 202, headers: CORS })
  }
  const saida = await tratar(corpo)
  if (!saida) return new Response(null, { status: 202, headers: CORS })
  return Response.json(saida, { headers: CORS })
}

export const _teste = { FERRAMENTAS, tratar, GUIA }
