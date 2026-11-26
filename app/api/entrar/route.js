import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

// Login por formulário comum (sem Server Action), pra não quebrar quando sai uma versão nova do site.
export async function POST(req) {
  const form = await req.formData()
  const email = String(form.get('email') || '').trim().toLowerCase()
  const senha = String(form.get('senha') || '')
  const volta = (msg) => NextResponse.redirect(new URL('/login?erro=' + encodeURIComponent(msg) + (form.get('next') ? '&next=' + encodeURIComponent(String(form.get('next'))) : ''), req.url), 303)

  const lista = (process.env.TEAM_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
  if (lista.length && !lista.includes(email)) return volta('Esse e-mail não está na equipe.')

  const next = String(form.get('next') || '')
  const destino = next.startsWith('/') && !next.startsWith('//') ? next : '/'
  let res = NextResponse.redirect(new URL(destino, req.url), 303)
  const db = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (l) => l.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
    },
  })
  const { error } = await db.auth.signInWithPassword({ email, password: senha })
  if (error) {
    const msg = /api key|apikey|jwt/i.test(error.message) || error.status === 401
      ? 'Configuração: a chave do Supabase na Vercel está errada (NEXT_PUBLIC_SUPABASE_ANON_KEY).'
      : /not confirmed/i.test(error.message)
        ? 'E-mail ainda não confirmado. Use "Primeiro acesso" abaixo.'
        : 'E-mail ou senha incorretos.'
    return volta(msg)
  }
  return res
}
