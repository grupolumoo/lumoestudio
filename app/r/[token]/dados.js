import { supabaseAdmin } from '@/lib/supabase/admin'
import { obterCaptacao } from '@/lib/dados'
import { idDoToken } from '@/lib/link'

// Carrega a captação do link público + as refs de cada vídeo.
export async function carregarRoteiro(token) {
  const id = idDoToken(token)
  if (!id) return null
  const db = supabaseAdmin()
  const c = await obterCaptacao(db, id)
  if (!c) return null
  const refIds = [...new Set((c.blocos || []).map((b) => b.referencia_id).filter(Boolean))]
  const refs = refIds.length
    ? (await db.from('referencias').select('id,titulo,url,plataforma,thumb_url,midia_url,autor').in('id', refIds)).data || []
    : []
  return { c, refs: Object.fromEntries(refs.map((r) => [r.id, r])) }
}

// "Sem fala. Texto: ..." vira só o texto, e a gente avisa que o vídeo não tem fala.
export function lerFala(fala = '') {
  const semFala = /^\s*sem fala/i.test(fala)
  const texto = fala.replace(/^\s*sem fala( na c[aâ]mera| pra c[aâ]mera)?( ou [^.]*)?\.\s*/i, '').trim()
  return { semFala, texto }
}
