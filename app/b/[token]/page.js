import { notFound } from 'next/navigation'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { obterBoard } from '@/lib/dados'
import BoardPublico from '@/components/BoardPublico'
import { responderBoard } from './acoes'
import Logo from '@/components/Logo'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Lumo · Aprovação de ideias', robots: { index: false } }

export default async function BoardCliente({ params }) {
  const { token } = await params
  if (!/^[0-9a-f]{16,64}$/i.test(token)) notFound()
  const b = await obterBoard(supabaseAdmin(), { token })
  if (!b) notFound()
  return (
    <main className="publico">
      <div className="faixa-lumo fixa">LUMO REC <i /> CONTEÚDO E COMUNICAÇÃO</div>
      <span className="anel-lumo" />
      <div className="marca" style={{ padding: '10px 0 34px' }}><Logo grande sub="" /></div>
      <div className="sobre">{b.cliente?.nome ? `Para ${b.cliente.nome}` : 'Aprovação'}</div>
      <h1 style={{ fontSize: 38 }}>{b.titulo}</h1>
      <p className="sub" style={{ fontSize: 16, marginBottom: 10 }}>{b.descricao || 'Separamos estas referências pra próxima produção. Marca o que você curtiu e o que não tem a ver com a marca.'}</p>
      {b.status === 'respondido' && <div className="aviso">Você já respondeu este board. Se mudar de ideia, pode enviar de novo.</div>}
      <BoardPublico token={token} itens={b.itens} responder={responderBoard} />
    </main>
  )
}
