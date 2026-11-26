import { supabaseServer } from '@/lib/supabase/server'
import { listarClientes, buscarRefs, obterBoard } from '@/lib/dados'
import { novaCaptacao } from '../../acoes'

export default async function Nova({ searchParams }) {
  const sp = await searchParams
  const db = await supabaseServer()
  const clientes = await listarClientes(db)
  let clienteId = sp.cliente || ''
  let marcadas = new Set(sp.ref ? [sp.ref] : [])
  let titulo = ''
  if (sp.board) {
    const b = await obterBoard(db, { id: sp.board })
    if (b) {
      b.itens.filter((i) => i.decisao === 'aprovado').forEach((i) => marcadas.add(i.ref.id))
      clienteId ||= b.cliente_id || ''
      titulo = b.titulo
    }
  }
  const [{ refs: doCliente }, { refs: favoritas }] = await Promise.all([
    clienteId ? buscarRefs(db, { cliente_id: clienteId, status: 'processada', limite: 40 }) : Promise.resolve({ refs: [] }),
    buscarRefs(db, { favorita: true, limite: 40 }),
  ])
  const extras = marcadas.size ? (await db.from('referencias').select('id,titulo,plataforma,thumb_url').in('id', [...marcadas])).data || [] : []
  const opcoes = [...new Map([...extras, ...doCliente, ...favoritas].map((r) => [r.id, r])).values()]
  return (
    <>
      <div className="sobre">Modo captação</div>
      <h1 style={{ marginBottom: 22 }}>Nova captação</h1>
      <form action={novaCaptacao} className="coluna" style={{ gap: 18, maxWidth: 980 }}>
        <div className="cartao grade g2">
          <label className="campo">Título<input className="input" name="titulo" defaultValue={titulo ? 'Captação · ' + titulo : ''} placeholder="Ex.: Kavia · gravação de dezembro" required /></label>
          <label className="campo">Cliente<select className="sel" name="cliente_id" defaultValue={clienteId}><option value="">—</option>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
          <label className="campo">Data<input className="input" type="date" name="data" /></label>
          <label className="campo">Local<input className="input" name="local" placeholder="Estúdio do cliente" /></label>
          <label className="campo" style={{ gridColumn: '1 / -1' }}>Objetivo do dia<input className="input" name="objetivo" placeholder="8 Reels: 3 educativos, 3 bastidores, 2 de oferta" /></label>
        </div>
        <div className="cartao">
          <h2>Quais refs entram?</h2>
          <p className="sub" style={{ marginTop: -8, marginBottom: 14 }}>A receita de gravação de cada ref vira uma cena com os takes. Dá pra editar tudo depois, ou pedir pro Claude montar o roteiro completo.</p>
          {opcoes.length ? (
            <div className="grade g2">
              {opcoes.map((r) => (
                <label key={r.id} className="linha cartao" style={{ padding: 10, cursor: 'pointer', flexWrap: 'nowrap' }}>
                  <input type="checkbox" name="ref_ids" value={r.id} defaultChecked={marcadas.has(r.id)} />
                  {r.thumb_url ? <img src={r.thumb_url} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8 }} /> : <span className="chip">{r.plataforma}</span>}
                  <span style={{ fontSize: 13 }}>{r.titulo || 'sem título'}{r._match ? <small className="laranja"> · {r._match.nota}/10</small> : null}</span>
                </label>
              ))}
            </div>
          ) : <p className="sub">Escolha um cliente (ou favorite refs) pra aparecerem sugestões aqui. Também dá pra criar vazia.</p>}
        </div>
        <button className="btn prim" style={{ alignSelf: 'flex-start' }}>Criar captação</button>
      </form>
    </>
  )
}
