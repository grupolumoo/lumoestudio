'use server'
import { supabaseAdmin } from '@/lib/supabase/admin'

// Resposta do cliente: só mexe nos itens do board daquele token.
export async function responderBoard(token, respostas, geral) {
  const db = supabaseAdmin()
  const { data: b } = await db.from('boards').select('id').eq('token', token).maybeSingle()
  if (!b) return { erro: 'Board não encontrado.' }
  const { data: itens } = await db.from('board_itens').select('id').eq('board_id', b.id)
  const validos = new Set((itens || []).map((i) => i.id))
  for (const [id, r] of Object.entries(respostas || {})) {
    if (!validos.has(id)) continue
    const decisao = ['aprovado', 'reprovado', 'pendente'].includes(r.decisao) ? r.decisao : 'pendente'
    await db.from('board_itens').update({ decisao, comentario_cliente: String(r.comentario || '').slice(0, 2000) || null }).eq('id', id)
  }
  await db.from('boards').update({ status: 'respondido', resposta_geral: String(geral || '').slice(0, 4000) || null, respondido_em: new Date().toISOString() }).eq('id', b.id)
  return { ok: true }
}
