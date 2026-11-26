'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import * as D from '@/lib/dados'
import { extrairLinks, listaDeTexto } from '@/lib/util'

async function sessao() {
  const db = await supabaseServer()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')
  return { db, user }
}

const txt = (f, k) => {
  const v = f.get(k)
  return v == null ? undefined : String(v).trim() || null
}

// ---------- caixa / refs ----------

export async function colarLinks(_, form) {
  const { db, user } = await sessao()
  const links = extrairLinks(String(form.get('links') || ''))
  if (!links.length) return { erro: 'Não achei nenhum link aí. Cola um endereço que comece com https://' }
  const r = await D.salvarLinks(db, { links, nota: txt(form, 'nota'), salvo_por: user.email.split('@')[0] })
  revalidatePath('/', 'layout')
  return { ok: `${r.criadas.length} salva(s)${r.repetidas.length ? ` · ${r.repetidas.length} já estava(m) no banco` : ''}` }
}

export async function salvarRefForm(form) {
  const { db } = await sessao()
  const id = txt(form, 'id')
  const dados = {
    titulo: txt(form, 'titulo'),
    nota: txt(form, 'nota'),
    resumo: txt(form, 'resumo'),
    gancho: txt(form, 'gancho'),
    por_que_funciona: txt(form, 'por_que_funciona'),
    formato: txt(form, 'formato'),
    estilo_camera: txt(form, 'estilo_camera'),
    trilha: txt(form, 'trilha'),
    tipo: txt(form, 'tipo'),
    plataforma: txt(form, 'plataforma'),
    viabilidade: txt(form, 'viabilidade'),
    viabilidade_motivo: txt(form, 'viabilidade_motivo'),
    thumb_url: txt(form, 'thumb_url'),
    midia_url: txt(form, 'midia_url'),
    tags: listaDeTexto(form.get('tags')),
    nichos: listaDeTexto(form.get('nichos')),
  }
  if (form.get('marcar_processada')) dados.marcar_processada = true
  await D.atualizarRef(db, id, dados)
  revalidatePath('/', 'layout')
  redirect(`/refs/${id}`)
}

export async function alternarFavorita(id, valor) {
  const { db } = await sessao()
  await D.atualizarRef(db, id, { favorita: valor })
  revalidatePath(`/refs/${id}`)
}

export async function mudarStatusRef(id, status) {
  const { db } = await sessao()
  await D.atualizarRef(db, id, { status })
  revalidatePath('/', 'layout')
}

export async function apagarRef(id) {
  const { db } = await sessao()
  await D.apagarRef(db, id)
  revalidatePath('/', 'layout')
  redirect('/refs')
}

export async function definirMidia(id, campo, url) {
  const { db } = await sessao()
  if (!['thumb_url', 'midia_url'].includes(campo)) return
  await D.atualizarRef(db, id, { [campo]: url })
  revalidatePath(`/refs/${id}`)
}

// ---------- clientes ----------

export async function salvarClienteForm(form) {
  const { db } = await sessao()
  const id = txt(form, 'id')
  const c = await D.salvarCliente(db, {
    id,
    nome: txt(form, 'nome'),
    nicho: txt(form, 'nicho'),
    cidade: txt(form, 'cidade'),
    instagram: txt(form, 'instagram'),
    site: txt(form, 'site'),
    drive_url: txt(form, 'drive_url'),
    cor: txt(form, 'cor') || '#FF5D21',
    tom_de_voz: txt(form, 'tom_de_voz'),
    publico: txt(form, 'publico'),
    posicionamento: txt(form, 'posicionamento'),
    entregas: txt(form, 'entregas'),
    acessos: txt(form, 'acessos'),
    notas: txt(form, 'notas'),
    ativo: form.get('ativo') !== 'nao',
    metas: Object.fromEntries(['videos', 'posts', 'carrosseis', 'stories'].map((k) => [k, Number(form.get('meta_' + k)) || 0]).filter(([, v]) => v > 0)),
    concorrentes: String(form.get('concorrentes_txt') || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [nome, instagram, obs] = l.split('|').map((x) => x.trim())
      return { nome, instagram: instagram || null, obs: obs || null }
    }),
    metas: Object.fromEntries(['videos', 'posts', 'carrosseis', 'stories'].map((k) => [k, Number(form.get('meta_' + k)) || 0]).filter(([, v]) => v > 0)),
    concorrentes: String(form.get('concorrentes_txt') || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [nome, instagram, obs] = l.split('|').map((x) => x.trim())
      return { nome, instagram: instagram || null, obs: obs || null }
    }),
    manual: {
      cores: listaDeTexto(form.get('manual_cores')),
      fontes: listaDeTexto(form.get('manual_fontes')),
      regras: txt(form, 'manual_regras'),
      nao_fazer: txt(form, 'manual_nao_fazer'),
    },
  })
  revalidatePath('/', 'layout')
  redirect(`/clientes/${c.id}`)
}

// ---------- boards ----------

export async function novoBoard(form) {
  const { db } = await sessao()
  const b = await D.criarBoard(db, { titulo: txt(form, 'titulo') || 'Board sem nome', cliente_id: txt(form, 'cliente_id'), descricao: txt(form, 'descricao') })
  const ref = txt(form, 'ref_id')
  if (ref) await D.adicionarAoBoard(db, b.id, [ref])
  revalidatePath('/boards')
  redirect(`/boards/${b.id}`)
}

export async function addRefBoard(form) {
  const { db } = await sessao()
  const board_id = txt(form, 'board_id')
  const ref_id = txt(form, 'ref_id')
  if (board_id && ref_id) await D.adicionarAoBoard(db, board_id, [ref_id])
  revalidatePath(`/boards/${board_id}`)
  redirect(`/boards/${board_id}`)
}

export async function salvarItemBoard(form) {
  const { db } = await sessao()
  const id = txt(form, 'item_id')
  await db.from('board_itens').update({ nota_lumo: txt(form, 'nota_lumo') }).eq('id', id)
  revalidatePath(`/boards/${txt(form, 'board_id')}`)
}

export async function removerItemBoard(item_id, board_id) {
  const { db } = await sessao()
  await db.from('board_itens').delete().eq('id', item_id)
  revalidatePath(`/boards/${board_id}`)
}

export async function moverItemBoard(board_id, item_id, direcao) {
  const { db } = await sessao()
  const { data: itens } = await db.from('board_itens').select('id,ordem').eq('board_id', board_id).order('ordem')
  const i = itens.findIndex((x) => x.id === item_id)
  const j = i + direcao
  if (i < 0 || j < 0 || j >= itens.length) return
  ;[itens[i], itens[j]] = [itens[j], itens[i]]
  await Promise.all(itens.map((x, k) => db.from('board_itens').update({ ordem: k }).eq('id', x.id)))
  revalidatePath(`/boards/${board_id}`)
}

export async function salvarBoardForm(form) {
  const { db } = await sessao()
  const id = txt(form, 'id')
  await db.from('boards').update({ titulo: txt(form, 'titulo'), descricao: txt(form, 'descricao'), cliente_id: txt(form, 'cliente_id'), status: txt(form, 'status') || 'rascunho' }).eq('id', id)
  revalidatePath(`/boards/${id}`)
}

export async function apagarBoard(id) {
  const { db } = await sessao()
  await db.from('boards').delete().eq('id', id)
  revalidatePath('/boards')
  redirect('/boards')
}

// ---------- captação ----------

export async function novaCaptacao(form) {
  const { db } = await sessao()
  const refs = form.getAll('ref_ids').map(String).filter(Boolean)
  let blocos = []
  if (refs.length) {
    const { data } = await db.from('referencias').select('id,titulo,receita,gancho').in('id', refs)
    blocos = refs.map((id) => data.find((r) => r.id === id)).filter(Boolean).map((r) => ({
      titulo: r.titulo || 'Cena',
      referencia_id: r.id,
      fala: r.gancho || '',
      takes: (r.receita?.takes || []).map((t) => ({ descricao: t.descricao, enquadramento: t.enquadramento, duracao_seg: t.duracao_seg })),
    }))
  }
  const c = await D.criarCaptacao(db, {
    titulo: txt(form, 'titulo') || 'Captação',
    cliente_id: txt(form, 'cliente_id'),
    data: txt(form, 'data'),
    local: txt(form, 'local'),
    objetivo: txt(form, 'objetivo'),
    checklist: ['Bateria carregada', 'Cartão/armazenamento livre', 'Microfone', 'Tripé', 'Luz', 'Gravar making of'],
    blocos,
  })
  revalidatePath('/captacao')
  redirect(`/captacao/${c.id}`)
}

export async function salvarCaptacao(id, dados) {
  const { db } = await sessao()
  await D.atualizarCaptacao(db, id, dados)
  revalidatePath(`/captacao/${id}`)
  return { ok: true }
}

export async function apagarCaptacao(id) {
  const { db } = await sessao()
  await db.from('captacoes').delete().eq('id', id)
  revalidatePath('/captacao')
  redirect('/captacao')
}

// ---------- trends ----------

export async function salvarTrendForm(form) {
  const { db } = await sessao()
  await D.salvarTrend(db, {
    id: txt(form, 'id'),
    titulo: txt(form, 'titulo'),
    descricao: txt(form, 'descricao'),
    como_usar: txt(form, 'como_usar'),
    plataforma: txt(form, 'plataforma'),
    tipo: txt(form, 'tipo'),
    url: txt(form, 'url'),
    nichos: listaDeTexto(form.get('nichos')),
    forca: Number(form.get('forca') || 3),
    valida_ate: txt(form, 'valida_ate'),
    fonte: txt(form, 'fonte') || 'equipe',
  })
  revalidatePath('/radar')
  redirect('/radar')
}

export async function apagarTrend(id) {
  const { db } = await sessao()
  await db.from('trends').delete().eq('id', id)
  revalidatePath('/radar')
}

// ---------- carrossel ----------

const MODELO_CARROSSEL = [
  { layout: 'capa', titulo: 'Título que *para* o scroll', texto: 'Uma linha que promete o que vem a seguir' },
  { layout: 'texto', titulo: 'O problema', texto: 'Explique em 2 ou 3 frases a dor que o público sente.' },
  { layout: 'lista', titulo: 'O que fazer', itens: ['Primeiro passo', 'Segundo passo', 'Terceiro passo'] },
  { layout: 'numero', numero: '3x', titulo: 'Um dado que prova', texto: 'Fonte do dado aqui' },
  { layout: 'cta', titulo: 'Gostou? *Salva* e manda pra quem precisa.', texto: '' },
]

export async function novoCarrossel(form) {
  const { db } = await sessao()
  const c = await D.salvarCarrossel(db, {
    titulo: txt(form, 'titulo') || 'Carrossel sem nome',
    cliente_id: txt(form, 'cliente_id'),
    formato: txt(form, 'formato') || '4:5',
    slides: MODELO_CARROSSEL,
  })
  revalidatePath('/carrossel')
  redirect(`/carrossel/${c.id}`)
}

export async function salvarCarrosselAcao(id, dados) {
  const { db } = await sessao()
  await D.salvarCarrossel(db, { ...dados, id })
  return { ok: true }
}

export async function apagarCarrossel(id) {
  const { db } = await sessao()
  await db.from('carrosseis').delete().eq('id', id)
  revalidatePath('/carrossel')
  redirect('/carrossel')
}

// ---------- calendário ----------

export async function novoItemCalendario(form) {
  const { db } = await sessao()
  await D.salvarCalendario(db, [{
    cliente_id: txt(form, 'cliente_id'),
    data: txt(form, 'data'),
    titulo: txt(form, 'titulo'),
    formato: txt(form, 'formato') || 'reels',
    status: 'ideia',
    descricao: txt(form, 'descricao'),
  }])
  revalidatePath('/calendario')
}

export async function mudarItemCalendario(id, campos) {
  const { db } = await sessao()
  await D.salvarCalendario(db, [{ id, ...campos }])
  revalidatePath('/calendario')
}

export async function apagarItemCalendario(id) {
  const { db } = await sessao()
  await db.from('calendario').delete().eq('id', id)
  revalidatePath('/calendario')
}

// ---------- compartilhar do celular ----------

export async function anotarCompartilhado(form) {
  const { db } = await sessao()
  const nota = txt(form, 'nota')
  const ids = form.getAll('ids').map(String)
  if (nota && ids.length) await db.from('referencias').update({ nota }).in('id', ids)
  redirect('/caixa')
}
