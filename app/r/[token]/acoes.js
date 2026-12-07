'use server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { idDoToken } from '@/lib/link'

// Resposta do cliente a um vídeo: só mexe na aprovação daquela cena.
export async function responderVideo(token, blocoId, decisao, comentario) {
  const id = idDoToken(token)
  if (!id) return { erro: 'Link inválido.' }
  const db = supabaseAdmin()
  const { data: c } = await db.from('captacoes').select('blocos').eq('id', id).maybeSingle()
  if (!c) return { erro: 'Roteiro não encontrado.' }
  const d = ['aprovado', 'ajustar', 'pendente'].includes(decisao) ? decisao : 'pendente'
  let achou = false
  const blocos = (c.blocos || []).map((b) => {
    if (b.id !== blocoId) return b
    achou = true
    return { ...b, aprovacao: { decisao: d, comentario: String(comentario || '').slice(0, 2000), em: new Date().toISOString() } }
  })
  if (!achou) return { erro: 'Esse vídeo não existe mais neste roteiro.' }
  const { error } = await db.from('captacoes').update({ blocos }).eq('id', id)
  if (error) return { erro: 'Não deu pra salvar. Tenta de novo.' }
  revalidatePath(`/r/${token}`)
  revalidatePath(`/captacao/${id}`)
  return { ok: true }
}

// Comentário geral: entra nas notas da captação, com data, pra equipe ver.
export async function responderGeral(token, texto) {
  const id = idDoToken(token)
  if (!id) return { erro: 'Link inválido.' }
  const t = String(texto || '').trim().slice(0, 4000)
  if (!t) return { erro: 'Escreve alguma coisa antes de enviar.' }
  const db = supabaseAdmin()
  const { data: c } = await db.from('captacoes').select('notas').eq('id', id).maybeSingle()
  if (!c) return { erro: 'Roteiro não encontrado.' }
  const quando = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })
  const notas = `💬 Comentário do cliente (${quando}): ${t}\n\n${c.notas || ''}`.trim()
  const { error } = await db.from('captacoes').update({ notas }).eq('id', id)
  if (error) return { erro: 'Não deu pra enviar. Tenta de novo.' }
  revalidatePath(`/captacao/${id}`)
  return { ok: true }
}
