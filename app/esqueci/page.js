import { enviarLink } from './actions'
import Logo from '@/components/Logo'

export const metadata = { title: 'Recuperar senha · Lumo Estúdio' }

export default async function Esqueci({ searchParams }) {
  const sp = await searchParams
  return (
    <main className="login">
      <div className="faixa-lumo fixa">LUMO REC <i /> CONTEÚDO E COMUNICAÇÃO</div>
      <span className="anel-lumo" />
      <form action={enviarLink} className="cartao coluna" style={{ gap: 16 }}>
        <div className="marca" style={{ padding: 0 }}><Logo grande /></div>
        {sp?.ok ? (
          <>
            <h2 style={{ marginBottom: 0 }}>Confira seu e-mail</h2>
            <p className="sub" style={{ margin: 0 }}>Se esse e-mail for da equipe, chega um link pra criar a senha em instantes. Veja também o spam.</p>
            <a className="btn" href="/login">Voltar</a>
          </>
        ) : (
          <>
            <div>
              <h2 style={{ marginBottom: 4 }}>Criar ou trocar senha</h2>
              <p className="sub" style={{ margin: 0 }}>A gente manda um link pro seu e-mail.</p>
            </div>
            <label className="campo">E-mail<input className="input" name="email" type="email" required autoComplete="email" /></label>
            <button className="btn prim">Enviar link</button>
            <a href="/login" className="sub" style={{ textAlign: 'center', margin: 0 }}>Voltar pro login</a>
          </>
        )}
      </form>
    </main>
  )
}
