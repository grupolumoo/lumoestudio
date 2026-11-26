'use server'
import { redirect } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'

export async function entrar(form) {
  const email = String(form.get('email') || '').trim().toLowerCase()
  const senha = String(form.get('senha') || '')
  const lista = (process.env.TEAM_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
  if (lista.length && !lista.includes(email)) redirect('/login?erro=' + encodeURIComponent('Esse e-mail não está na equipe.'))
  const db = await supabaseServer()
  const { error } = await db.auth.signInWithPassword({ email, password: senha })
  if (error) redirect('/login?erro=' + encodeURIComponent('E-mail ou senha incorretos.'))
  redirect('/')
}

export async function sair() {
  const db = await supabaseServer()
  await db.auth.signOut()
  redirect('/login')
}
