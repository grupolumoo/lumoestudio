import Link from 'next/link'
import { supabaseServer } from '@/lib/supabase/server'
import { listarBoards, listarClientes } from '@/lib/dados'
import { novoBoard } from '../acoes'
import { dataBR } from '@/lib/util'

const ROTULO = { rascunho: 'rascunho', enviado: 'aguardando cliente', respondido: 'cliente respondeu' }

export default async function Boards({ searchParams }) {
  const sp = await searchParams
  const db = await supabaseServer()
  const [boards, clientes] = await Promise.all([listarBoards(db), listarClientes(db)])
  return (
    <>
      <div className="topo-pagina">
        <div>
          <div className="sobre">Boards</div>
          <h1>Direção aprovada <span className="laranja">antes</span> de gravar</h1>
          <p className="sub">Junte as refs, escreva como a gente adaptaria e mande o link. O cliente aprova ou reprova cada uma e comenta, sem precisar de login.</p>
        </div>
      </div>
      <form action={novoBoard} className="cartao linha" style={{ marginBottom: 22 }}>
        <input className="input" name="titulo" placeholder="Ex.: Kavia · Reels de dezembro" required style={{ flex: 2, minWidth: 220 }} />
        <select className="sel" name="cliente_id" defaultValue={sp.cliente || ''} style={{ flex: 1, minWidth: 160 }}>
          <option value="">Cliente</option>
          {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <button className="btn prim">Criar board</button>
      </form>
      {boards.length ? (
        <table className="tabela">
          <thead><tr><th>Board</th><th>Cliente</th><th>Refs</th><th>Status</th><th>Criado</th></tr></thead>
          <tbody>
            {boards.map((b) => (
              <tr key={b.id}>
                <td><Link href={`/boards/${b.id}`}><b>{b.titulo}</b></Link></td>
                <td>{b.cliente?.nome || '—'}</td>
                <td>{b.board_itens?.[0]?.count || 0}</td>
                <td><span className={'chip ' + (b.status === 'respondido' ? 'facil' : b.status === 'enviado' ? 'media' : '')}>{ROTULO[b.status] || b.status}</span></td>
                <td style={{ color: 'var(--suave)' }}>{dataBR(b.criado_em)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <div className="vazio">Nenhum board ainda.</div>}
    </>
  )
}
