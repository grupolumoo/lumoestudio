// Servidor MCP do Lumo Estúdio (Streamable HTTP, sem estado, respostas JSON).
// O Claude conecta aqui como "conector personalizado" e usa o plano de vocês, sem custo de API.
import { supabaseAdmin } from './supabase/admin'
import * as D from './dados'
import { siteUrl } from './util'
import { linkCaptacaoCliente } from './link'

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
- Aprovação do roteiro pelo cliente: toda captação tem um link_cliente (/r/...). Nele o cliente vê, vídeo por vídeo,
  a referência grande à esquerda e, ao lado, nota_cliente ("da referência pra você"), a fala (ou o texto na tela),
  os takes ("como vamos gravar") e a legenda, e aprova ou pede ajuste. Por isso:
  - Preencha nota_cliente em todo bloco com referência: o que pegamos da ref e o que muda pra esse cliente, sem jargão interno.
  - Escreva os takes de um jeito que o cliente entenda. obs é só pra equipe (não aparece no link).
  - Separe sempre: fala = só o que é falado pra câmera (vazio se não tem); tela = lista com cada texto escrito, na ordem;
    audio = narração em off/efeitos/som. Nunca misture texto de tela dentro de fala.
  - A resposta fica em blocos[].aprovacao ({decisao: aprovado|ajustar, comentario}); o comentário geral entra no topo das notas.
    Ao atualizar a captação, a aprovação de cada vídeo é mantida (casada por id ou título). Leia antes de reescrever as notas.

## Carrossel
Use carrossel_criar. 6 a 9 slides, no tom de voz do cliente (cliente_obter). Estrutura que funciona:
capa (gancho forte, 3 a 8 palavras, destaque com *asteriscos*) → contexto/problema (texto) → conteúdo (lista, numero, texto, citacao)
→ cta no último slide. Layouts: capa, texto, lista (itens[]), numero (numero + titulo + texto), citacao (texto = frase, titulo = autor),
imagem (imagem = URL), cta. Texto curto: título até ~12 palavras, texto até ~35 palavras por slide. Escreva também a legenda com CTA.
As cores e fontes vêm sozinhas do manual do cliente: não mande estilo, a não ser que pedirem.

## Calendário e metas
calendario_progresso mostra, por cliente, a meta do contrato (clientes.metas: videos, posts, carrosseis, stories) e o que já está planejado no mês.
Pra montar o mês: bata a meta de cada cliente, distribua de 2 a 4 por semana, use refs que combinam (refs_buscar com cliente_id) e trends ativas
(trends_listar), e respeite datas comemorativas do nicho. Salve com calendario_salvar (vários itens de uma vez), status "ideia".

## Entregas (o que já fizemos)
entregas_salvar grava posts publicados e arquivos entregues, com métricas. Puxe do mLabs (posts publicados do perfil do cliente) e do Drive
(pasta ENTREGAS do cliente). Use externo_id (id do post no mLabs ou id do arquivo no Drive) pra não duplicar. Marque destaque=true nos
posts acima da média do próprio cliente (alcance ou engajamento). Esses destaques são a melhor referência do que funciona pra ele.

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
  titulo: str('Headline/nome da cena ou vídeo'), referencia_id: str('id da ref (opcional)'), nota_cliente: str('Pro cliente ler: o que pegamos da referência e o que muda pra ele (1-2 frases, sem jargão interno)'), fala: str('Só o que a pessoa fala pra câmera, palavra por palavra. Vazio se o vídeo não tem fala'), tela: arr('Textos que aparecem escritos na tela, um por item, na ordem (sem aspas nem rótulos)'), audio: str('Áudio que não é fala pra câmera: narração em off, som ambiente, efeito, trilha'), obs: str('Luz, figurino, props'), legenda: str('Legenda do post com CTA'),
  takes: arr('Takes', S({ descricao: str(''), enquadramento: str(''), duracao_seg: int('') }, ['descricao'])),
}, ['titulo'])

const SLIDE = S({ layout: { type: 'string', enum: ['capa', 'texto', 'lista', 'numero', 'citacao', 'imagem', 'cta'] }, titulo: str(''), texto: str(''), itens: arr(''), numero: str(''), imagem: str('URL'), fundo: { type: 'string', enum: ['auto', 'escuro', 'claro'] } }, ['layout'])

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
      cor: str('Hex'), tom_de_voz: str(''), publico: str(''), posicionamento: str(''), entregas: str(''), acessos: str(''), notas: str('Substitui o texto inteiro: leia antes com cliente_obter e mantenha o que já existe'), ativo: bool(''),
      metas: S({ videos: int(''), posts: int(''), carrosseis: int(''), stories: int('') }),
      concorrentes: arr('Concorrentes', S({ nome: str(''), instagram: str(''), site: str(''), obs: str('') }, ['nome'])),
      mlabs_perfil: str('id do perfil no mLabs (ext_...)'),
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
      return { ok: true, id: c.id, link: `${siteUrl()}/captacao/${c.id}`, link_cliente: linkCaptacaoCliente(c.id) }
    },
  },
  {
    name: 'captacao_obter', description: 'Dados de uma captação.',
    inputSchema: S({ id: str('') }, ['id']), annotations: { readOnlyHint: true },
    run: async (db, a) => {
      const c = await D.obterCaptacao(db, a.id)
      return c ? { ...c, link_cliente: linkCaptacaoCliente(c.id) } : null
    },
  },
  {
    name: 'captacao_atualizar', description: 'Atualiza uma captação. "blocos" substitui todas as cenas.',
    inputSchema: S({ id: str(''), titulo: str(''), cliente_id: str(''), data: str(''), local: str(''), objetivo: str(''), status: { type: 'string', enum: ['planejada', 'gravando', 'concluida'] }, checklist: arr('', S({ item: str(''), feito: bool('') }, ['item'])), blocos: arr('', BLOCO), notas: str('') }, ['id']),
    run: async (db, a) => {
      const { id, ...resto } = a
      const c = await D.atualizarCaptacao(db, id, resto)
      return { ok: true, id: c.id, link: `${siteUrl()}/captacao/${c.id}`, link_cliente: linkCaptacaoCliente(c.id) }
    },
  },
  {
    name: 'captacoes_listar', description: 'Lista captações (opcional: de um cliente).',
    inputSchema: S({ cliente_id: str('') }), annotations: { readOnlyHint: true },
    run: async (db, a) => (await D.listarCaptacoes(db, a)).map((k) => ({ id: k.id, titulo: k.titulo, data: k.data, status: k.status, cliente: k.cliente?.nome, cenas: (k.blocos || []).length, aprovados: (k.blocos || []).filter((b) => b.aprovacao?.decisao === 'aprovado').length, ajustes: (k.blocos || []).filter((b) => b.aprovacao?.decisao === 'ajustar').length, link_cliente: linkCaptacaoCliente(k.id) })),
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
  {
    name: 'carrossel_criar', description: 'Cria um carrossel no manual do cliente (cores, fontes e @ automáticos). Devolve o link do editor.',
    inputSchema: S({ titulo: str(''), cliente_id: str(''), formato: { type: 'string', enum: ['4:5', '1:1', '9:16'] }, legenda: str('Legenda com CTA'), slides: arr('Slides', SLIDE), referencia_id: str('') }, ['titulo', 'slides']),
    run: async (db, a) => {
      const c = await D.salvarCarrossel(db, { formato: '4:5', ...a })
      return { ok: true, id: c.id, link: `${siteUrl()}/carrossel/${c.id}` }
    },
  },
  {
    name: 'carrossel_atualizar', description: 'Atualiza um carrossel. "slides" substitui todos.',
    inputSchema: S({ id: str(''), titulo: str(''), cliente_id: str(''), formato: { type: 'string', enum: ['4:5', '1:1', '9:16'] }, status: { type: 'string', enum: ['rascunho', 'aprovado', 'publicado'] }, legenda: str(''), slides: arr('', SLIDE) }, ['id']),
    run: async (db, a) => { const c = await D.salvarCarrossel(db, a); return { ok: true, id: c.id, link: `${siteUrl()}/carrossel/${c.id}` } },
  },
  {
    name: 'carrossel_obter', description: 'Dados de um carrossel.', inputSchema: S({ id: str('') }, ['id']), annotations: { readOnlyHint: true },
    run: async (db, a) => { const c = await D.obterCarrossel(db, a.id); if (!c) return { erro: 'não encontrado' }; const { cliente, ...r } = c; return { ...r, cliente: cliente?.nome } },
  },
  {
    name: 'carrosseis_listar', description: 'Lista carrosséis (opcional: de um cliente).', inputSchema: S({ cliente_id: str('') }), annotations: { readOnlyHint: true },
    run: async (db, a) => (await D.listarCarrosseis(db, a)).map((k) => ({ id: k.id, titulo: k.titulo, status: k.status, cliente: k.cliente?.nome, slides: (k.slides || []).length })),
  },
  {
    name: 'calendario_salvar', description: 'Cria (sem id) ou atualiza (com id) itens do calendário. Aceita vários de uma vez.',
    inputSchema: S({ itens: arr('Itens', S({ id: str(''), cliente_id: str(''), data: str('AAAA-MM-DD'), titulo: str('Pauta'), formato: { type: 'string', enum: ['reels', 'carrossel', 'post', 'story', 'video'] }, status: { type: 'string', enum: ['ideia', 'roteiro', 'gravado', 'editando', 'aprovado', 'publicado'] }, descricao: str(''), referencia_id: str(''), captacao_id: str(''), carrossel_id: str(''), trend_id: str('') })) }, ['itens']),
    run: async (db, a) => { const r = await D.salvarCalendario(db, a.itens); return { ok: true, salvos: r.length, link: `${siteUrl()}/calendario` } },
  },
  {
    name: 'calendario_listar', description: 'Itens do calendário num período (opcional: de um cliente).',
    inputSchema: S({ de: str('AAAA-MM-DD'), ate: str('AAAA-MM-DD'), cliente_id: str('') }), annotations: { readOnlyHint: true },
    run: async (db, a) => (await D.listarCalendario(db, a)).map((i) => ({ id: i.id, data: i.data, cliente: i.cliente?.nome, cliente_id: i.cliente_id, titulo: i.titulo, formato: i.formato, status: i.status })),
  },
  {
    name: 'calendario_progresso', description: 'Por cliente: meta do contrato no mês x o que já está planejado ou feito.',
    inputSchema: S({ mes: str('AAAA-MM') }), annotations: { readOnlyHint: true },
    run: async (db, a) => D.progressoMes(db, a.mes),
  },
  {
    name: 'entregas_salvar', description: 'Grava entregas (posts publicados, vídeos, artes) de clientes, com métricas. Não duplica quando vem externo_id.',
    inputSchema: S({ entregas: arr('Entregas', S({ cliente_id: str(''), titulo: str(''), tipo: str('reels | carrossel | post | story | video | foto'), publicado_em: str('ISO'), mes: str('AAAA-MM'), link: str('URL do post'), drive_url: str(''), thumb_url: str(''), legenda: str(''), metricas: S({ alcance: int(''), impressoes: int(''), views: int(''), curtidas: int(''), comentarios: int(''), salvos: int(''), compartilhamentos: int(''), engajamento: int('') }), destaque: bool('Acima da média do cliente'), origem: { type: 'string', enum: ['mlabs', 'drive', 'manual'] }, externo_id: str('id no mLabs/Drive'), notas: str('') }, ['cliente_id', 'titulo'])) }, ['entregas']),
    run: async (db, a) => D.salvarEntregas(db, a.entregas),
  },
  {
    name: 'entregas_listar', description: 'Entregas de um cliente (o que já fizemos e como performou).',
    inputSchema: S({ cliente_id: str(''), mes: str('AAAA-MM'), limite: int('') }), annotations: { readOnlyHint: true },
    run: async (db, a) => (await D.listarEntregas(db, a)).map(({ legenda, ...e }) => ({ ...e, legenda: legenda?.slice(0, 160) })),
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
