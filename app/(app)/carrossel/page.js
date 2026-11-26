import Link from 'next/link'
import { supabaseServer } from '@/lib/supabase/server'
import { listarCarrosseis, listarClientes } from '@/lib/dados'
import { novoCarrossel } from '../acoes'
import { Copiar } from '@/components/Cliente'
import MiniCarrossel from '@/components/MiniCarrossel'
import { dataBR } from '@/lib/util'

const COMANDO = 'Cria no Lumo Estúdio um carrossel pra [cliente] sobre [tema], com 6 a 8 slides no tom de voz e no manual dele, e escreve a legenda.'

export default async function Carrosseis({ searchParams }) {
  const sp = await searchParams
  const db = await supabaseServer()
  const [lista, clientes] = await Promise.all([listarCarrosseis(db, { cliente_id: sp.cliente }), listarClientes(db)])
  const { data: completos } = await db.from('clientes').select('id,nome,cor,instagram,manual').eq('ativo', true)
  return (
    <>
      <div className="topo-pagina">
        <div>
          <div className="sobre">Gerador de carrossel</div>
          <h1>Carrossel no <span className="laranja">manual</span> de cada cliente</h1>
          <p className="sub">Cores, fontes e @ do cliente já aplicados. Edite slide a slide e baixe os PNGs prontos pra postar.</p>
        </div>
      </div>
      <form action={novoCarrossel} className="cartao linha" style={{ marginBottom: 16 }}>
        <input className="input" name="titulo" placeholder="Tema do carrossel" required style={{ flex: 2, minWidth: 220 }} />
        <select className="sel" name="cliente_id" defaultValue={sp.cliente || ''} style={{ flex: 1, minWidth: 160 }}>
          <option value="">Lumo</option>
          {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <select className="sel" name="formato" defaultValue="4:5" style={{ width: 150 }}>
          <option value="4:5">Feed 4:5</option><option value="1:1">Quadrado</option><option value="9:16">Story 9:16</option>
        </select>
        <button className="btn prim">Criar</button>
      </form>
      <div className="comando" style={{ marginBottom: 22 }}>
        <span><b className="laranja">Ou peça pro Claude:</b> {COMANDO}</span>
        <Copiar texto={COMANDO} rotulo="Copiar comando" />
      </div>
      {lista.length ? (
        <div className="grade g4">
          {lista.map((k) => (
            <Link key={k.id} href={`/carrossel/${k.id}`} className="cartao ref coluna" style={{ padding: 14 }}>
              <MiniCarrossel carrossel={k} cliente={(completos || []).find((c) => c.id === k.cliente?.id)} />
              <b>{k.titulo}</b>
              <small style={{ color: 'var(--suave)' }}>{k.cliente?.nome || 'Lumo'} · {(k.slides || []).length} slides · {k.status} · {dataBR(k.atualizado_em)}</small>
            </Link>
          ))}
        </div>
      ) : <div className="vazio">Nenhum carrossel ainda.</div>}
    </>
  )
}
