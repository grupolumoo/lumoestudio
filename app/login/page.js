import Logo from '@/components/Logo'
import PegarConvite from '@/components/PegarConvite'

export const metadata = { title: 'Entrar · Lumo Estúdio' }

export default async function Login({ searchParams }) {
  const sp = await searchParams
  return (
    <main className="login">
      <PegarConvite />
      <div className="faixa-lumo fixa">LUMO REC <i /> CONTEÚDO E COMUNICAÇÃO</div>
      <span className="anel-lumo" />
      <form action="/api/entrar" method="post" className="cartao coluna" style={{ gap: 16 }}>
        <div className="marca" style={{ padding: 0 }}><Logo grande /></div>
        <div>
          <h2 style={{ marginBottom: 4 }}>Entrar</h2>
          <p className="sub" style={{ margin: 0 }}>Acesso só da equipe.</p>
        </div>
        <input type="hidden" name="next" value={sp?.next || ''} />
        <label className="campo">E-mail<input className="input" name="email" type="email" required autoComplete="email" /></label>
        <label className="campo">Senha<input className="input" name="senha" type="password" required autoComplete="current-password" /></label>
        {sp?.erro && <div className="aviso">{sp.erro}</div>}
        <button className="btn prim">Entrar</button>
        <a href="/esqueci" className="sub" style={{ textAlign: 'center', margin: 0 }}>Primeiro acesso ou esqueceu a senha?</a>
      </form>
    </main>
  )
}
