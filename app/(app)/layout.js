import { redirect } from 'next/navigation'
import Nav from '@/components/Nav'
import { supabaseServer } from '@/lib/supabase/server'
import { sair } from '@/app/login/actions'

export default async function AppLayout({ children }) {
  const db = await supabaseServer()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')
  const { count } = await db.from('referencias').select('id', { count: 'exact', head: true }).eq('status', 'caixa')
  return (
    <div className="app">
      <Nav contagens={{ caixa: count || 0 }} email={user.email} sair={sair} />
      <main className="conteudo">
        <div className="faixa-lumo">LUMO REC <i /> CONTEÚDO E COMUNICAÇÃO</div>
        {children}
      </main>
    </div>
  )
}
