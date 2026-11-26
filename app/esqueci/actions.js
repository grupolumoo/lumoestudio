'use server'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { supabaseServer } from '@/lib/supabase/server'

export async function enviarLink(form) {
  const email = String(form.get('email') || '').trim().toLowerCase()
  const h = await headers()
  const base = (process.env.NEXT_PUBLIC_SITE_URL || `https://${h.get('host')}`).replace(/\/$/, '')
  const db = await supabaseServer()
  // Não conta se o e-mail existe ou não (não dá pista pra quem não é da equipe).
  await db.auth.resetPasswordForEmail(email, { redirectTo: `${base}/definir-senha` })
  redirect('/esqueci?ok=1')
}
