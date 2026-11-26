'use client'
import { useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/browser'
import Logo from '@/components/Logo'

export default function DefinirSenha() {
  const [estado, setEstado] = useState('carregando') // carregando | pronto | sem-link | salvando | ok
  const [erro, setErro] = useState(null)
  const [email, setEmail] = useState('')

  useEffect(() => {
    const db = supabaseBrowser()
    ;(async () => {
      try {
        const hash = new URLSearchParams(window.location.hash.slice(1))
        const query = new URLSearchParams(window.location.search)
        if (hash.get('error_description')) throw new Error(hash.get('error_description'))
        if (hash.get('access_token') && hash.get('refresh_token')) {
          const { error } = await db.auth.setSession({ access_token: hash.get('access_token'), refresh_token: hash.get('refresh_token') })
          if (error) throw error
        } else if (query.get('code')) {
          const { error } = await db.auth.exchangeCodeForSession(query.get('code'))
          if (error) throw error
        } else if (query.get('token_hash')) {
          const { error } = await db.auth.verifyOtp({ token_hash: query.get('token_hash'), type: query.get('type') || 'recovery' })
          if (error) throw error
        }
        window.history.replaceState(null, '', '/definir-senha')
        const { data: { user } } = await db.auth.getUser()
        if (!user) { setEstado('sem-link'); return }
        setEmail(user.email)
        setEstado('pronto')
      } catch (e) {
        setErro(traduzir(e.message))
        setEstado('sem-link')
      }
    })()
  }, [])

  async function salvar(ev) {
    ev.preventDefault()
    const f = new FormData(ev.currentTarget)
    const s1 = String(f.get('senha')), s2 = String(f.get('senha2'))
    if (s1.length < 8) return setErro('Use pelo menos 8 caracteres.')
    if (s1 !== s2) return setErro('As duas senhas não batem.')
    setErro(null); setEstado('salvando')
    const { error } = await supabaseBrowser().auth.updateUser({ password: s1 })
    if (error) { setErro(traduzir(error.message)); setEstado('pronto'); return }
    setEstado('ok')
    setTimeout(() => window.location.assign('/'), 1200)
  }

  return (
    <main className="login">
      <div className="faixa-lumo fixa">LUMO REC <i /> CONTEÚDO E COMUNICAÇÃO</div>
      <span className="anel-lumo" />
      <div className="cartao coluna" style={{ gap: 16 }}>
        <div className="marca" style={{ padding: 0 }}><Logo grande /></div>
        {estado === 'carregando' && <p className="sub">Validando seu link…</p>}
        {estado === 'sem-link' && (
          <>
            <h2 style={{ marginBottom: 0 }}>Link inválido ou vencido</h2>
            <p className="sub" style={{ margin: 0 }}>{erro || 'Abra de novo o link do e-mail ou peça um novo.'}</p>
            <a className="btn prim" href="/esqueci">Receber um link novo</a>
          </>
        )}
        {(estado === 'pronto' || estado === 'salvando') && (
          <form onSubmit={salvar} className="coluna" style={{ gap: 14 }}>
            <div>
              <h2 style={{ marginBottom: 4 }}>Crie sua senha</h2>
              <p className="sub" style={{ margin: 0 }}>{email}</p>
            </div>
            <label className="campo">Nova senha<input className="input" name="senha" type="password" autoComplete="new-password" required minLength={8} /></label>
            <label className="campo">Repita a senha<input className="input" name="senha2" type="password" autoComplete="new-password" required minLength={8} /></label>
            {erro && <div className="aviso">{erro}</div>}
            <button className="btn prim" disabled={estado === 'salvando'}>{estado === 'salvando' ? 'Salvando…' : 'Salvar e entrar'}</button>
          </form>
        )}
        {estado === 'ok' && <><h2>Senha criada ✓</h2><p className="sub" style={{ margin: 0 }}>Entrando no Estúdio…</p></>}
      </div>
    </main>
  )
}

function traduzir(m = '') {
  if (/expired|invalid/i.test(m)) return 'Esse link já venceu ou já foi usado. Peça um novo abaixo.'
  if (/same.*password|different from the old/i.test(m)) return 'A senha nova precisa ser diferente da anterior.'
  if (/weak|short/i.test(m)) return 'Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.'
  return m
}
