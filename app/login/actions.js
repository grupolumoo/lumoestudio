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
  if (error) {
    const msg = /api key|apikey|jwt|401/i.test(error.message) || error.status === 401
      ? 'Configuração: a chave do Supabase na Vercel está errada (NEXT_PUBLIC_SUPABASE_ANON_KEY).'
      : /not confirmed/i.test(error.message)
        ? 'E-mail ainda não confirmado. Use "Primeiro acesso" abaixo.'
        : 'E-mail ou senha incorretos.'
    redirect('/login?erro=' + encodeURIComponent(msg))
  }
  redirect('/')
}

export async function sair() {
  const db = await supabaseServer()
  await db.auth.signOut()
  redirect('/login')
}
