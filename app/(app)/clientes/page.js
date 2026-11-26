import Link from 'next/link'
import { supabaseServer } from '@/lib/supabase/server'
import { listarClientes } from '@/lib/dados'
import { igUsuario } from '@/lib/util'

export default async function Clientes({ searchParams }) {
  const sp = await searchParams
  const db = await supabaseServer()
  const clientes = await listarClientes(db, { incluir_inativos: sp.todos === '1' })
  return (
    <>
      <div className="topo-pagina">
        <div>
          <div className="sobre">Clientes</div>
          <h1>Quem a gente atende</h1>
          <p className="sub">Tudo de cada cliente num lugar só: marca, contrato, Drive, Instagram, refs que combinam, boards e captações.</p>
        </div>
        <div className="linha">
          <Link href={sp.todos === '1' ? '/clientes' : '/clientes?todos=1'} className="btn fantasma">{sp.todos === '1' ? 'Só ativos' : 'Mostrar inativos'}</Link>
          <Link href="/clientes/novo" className="btn prim">+ Novo cliente</Link>
        </div>
      </div>
      {clientes.length ? (
        <div className="grade g3">
          {clientes.map((c) => (
            <Link key={c.id} href={`/clientes/${c.id}`} className="cartao cliente-card ref" style={{ padding: 18 }}>
              <span className="avatar" style={{ background: c.cor || 'var(--acao)' }}>{c.nome.slice(0, 1).toUpperCase()}</span>
              <span>
                <b style={{ fontSize: 15 }}>{c.nome}</b>{!c.ativo && <span className="chip" style={{ marginLeft: 6 }}>inativo</span>}<br />
                <small style={{ color: 'var(--suave)' }}>{[c.nicho, c.cidade, c.instagram && '@' + igUsuario(c.instagram)].filter(Boolean).join(' · ')}</small>
              </span>
            </Link>
          ))}
        </div>
      ) : <div className="vazio">Nenhum cliente ainda. Cadastre aqui ou peça pro Claude: “cadastra os clientes da Lumo no Estúdio”.</div>}
    </>
  )
}
