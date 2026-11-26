import Link from 'next/link'
import { supabaseServer } from '@/lib/supabase/server'
import { buscarRefs, listarClientes } from '@/lib/dados'
import RefCard from '@/components/RefCard'
import { PLATAFORMAS, TIPOS, VIABILIDADES } from '@/lib/util'

export default async function Refs({ searchParams }) {
  const sp = await searchParams
  const db = await supabaseServer()
  const filtros = { q: sp.q, plataforma: sp.plataforma, tipo: sp.tipo, viabilidade: sp.viabilidade, cliente_id: sp.cliente, favorita: sp.fav === '1', status: sp.status || undefined, pagina: sp.p, limite: 60 }
  const [{ refs, total }, clientes] = await Promise.all([buscarRefs(db, filtros), listarClientes(db)])
  const pagina = Number(sp.p) || 1
  const qs = (p) => '?' + new URLSearchParams({ ...sp, p: String(p) }).toString()
  return (
    <>
      <div className="topo-pagina">
        <div>
          <div className="sobre">Banco de referências</div>
          <h1>{total} referência{total === 1 ? '' : 's'}</h1>
          <p className="sub">Busca pelo que você quer gravar: “gancho de erro pilates”, “POV restaurante”, “antes e depois”.</p>
        </div>
        <Link href="/caixa" className="btn prim">+ Salvar</Link>
      </div>
      <form className="filtros">
        <input className="input" name="q" defaultValue={sp.q || ''} placeholder="Buscar por ideia, gancho, nicho, tag…" />
        <select className="sel" name="cliente" defaultValue={sp.cliente || ''}>
          <option value="">Combina com…</option>
          {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <select className="sel" name="plataforma" defaultValue={sp.plataforma || ''}>
          <option value="">Plataforma</option>
          {PLATAFORMAS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="sel" name="tipo" defaultValue={sp.tipo || ''}>
          <option value="">Formato</option>
          {TIPOS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="sel" name="viabilidade" defaultValue={sp.viabilidade || ''}>
          <option value="">Viabilidade</option>
          {Object.entries(VIABILIDADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="sel" name="status" defaultValue={sp.status || ''}>
          <option value="">Caixa + prontas</option>
          <option value="processada">Só prontas</option>
          <option value="caixa">Só caixa</option>
          <option value="arquivada">Arquivadas</option>
        </select>
        <div className="linha" style={{ flexWrap: 'nowrap' }}>
          <label className="chip" style={{ cursor: 'pointer' }}><input type="checkbox" name="fav" value="1" defaultChecked={sp.fav === '1'} /> ★</label>
          <button className="btn prim">Filtrar</button>
        </div>
      </form>
      {refs.length ? <div className="mural">{refs.map((r) => <RefCard key={r.id} r={r} />)}</div> : <div className="vazio">Nada encontrado com esses filtros.</div>}
      {total > 60 && (
        <div className="linha mt" style={{ justifyContent: 'center' }}>
          {pagina > 1 && <Link className="btn" href={qs(pagina - 1)}>← Anterior</Link>}
          <span className="chip">página {pagina} de {Math.ceil(total / 60)}</span>
          {pagina * 60 < total && <Link className="btn" href={qs(pagina + 1)}>Próxima →</Link>}
        </div>
      )}
    </>
  )
}
