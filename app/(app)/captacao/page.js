import Link from 'next/link'
import { supabaseServer } from '@/lib/supabase/server'
import { listarCaptacoes } from '@/lib/dados'
import { dataBR } from '@/lib/util'

export default async function Captacoes() {
  const caps = await listarCaptacoes(await supabaseServer())
  return (
    <>
      <div className="topo-pagina">
        <div>
          <div className="sobre">Modo captação</div>
          <h1>Chegar no set com <span className="laranja">tudo pronto</span></h1>
          <p className="sub">Cada captação vira uma lista de cenas e takes pra abrir no celular e ir marcando enquanto grava.</p>
        </div>
        <Link href="/captacao/nova" className="btn prim">+ Nova captação</Link>
      </div>
      {caps.length ? (
        <div className="grade g3">
          {caps.map((k) => {
            const takes = (k.blocos || []).flatMap((b) => b.takes || [])
            const feitos = takes.filter((t) => t.feito).length
            return (
              <Link key={k.id} href={`/captacao/${k.id}`} className="cartao ref coluna" style={{ padding: 18 }}>
                <div className="linha entre"><span className="chip" style={{ borderColor: k.cliente?.cor }}>{k.cliente?.nome || 'sem cliente'}</span><span className="chip">{k.status}</span></div>
                <b style={{ fontSize: 16 }}>{k.titulo}</b>
                <small style={{ color: 'var(--suave)' }}>{dataBR(k.data) || 'sem data'}{k.local ? ' · ' + k.local : ''} · {(k.blocos || []).length} cenas · {takes.length} takes</small>
                <div className="barra"><div style={{ width: takes.length ? (feitos / takes.length) * 100 + '%' : 0 }} /></div>
              </Link>
            )
          })}
        </div>
      ) : <div className="vazio">Nenhuma captação planejada.</div>}
    </>
  )
}
