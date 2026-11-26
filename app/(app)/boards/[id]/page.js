import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { obterBoard, listarClientes } from '@/lib/dados'
import { salvarBoardForm, salvarItemBoard, removerItemBoard, moverItemBoard, apagarBoard } from '../../acoes'
import { Acao, Copiar } from '@/components/Cliente'
import { siteUrl, dataBR } from '@/lib/util'

const DEC = { aprovado: ['facil', 'Aprovou'], reprovado: ['dificil', 'Reprovou'], pendente: ['', 'Sem resposta'] }

export default async function Board({ params }) {
  const { id } = await params
  const db = await supabaseServer()
  const [b, clientes] = await Promise.all([obterBoard(db, { id }), listarClientes(db)])
  if (!b) notFound()
  const link = `${siteUrl()}/b/${b.token}`
  const aprovados = b.itens.filter((i) => i.decisao === 'aprovado').length
  return (
    <>
      <Link href="/boards" className="chip">← boards</Link>
      <div className="topo-pagina" style={{ marginTop: 16 }}>
        <div>
          <div className="sobre">{b.cliente?.nome || 'Board'}</div>
          <h1>{b.titulo}</h1>
          {b.status === 'respondido' && <p className="sub">Cliente respondeu em {dataBR(b.respondido_em)}: {aprovados} de {b.itens.length} aprovadas.</p>}
        </div>
        <div className="linha">
          <a href={link} target="_blank" rel="noreferrer" className="btn">Ver como o cliente ↗</a>
          <Copiar texto={link} rotulo="Copiar link pro cliente" className="btn prim" />
        </div>
      </div>

      <form action={salvarBoardForm} className="cartao grade" style={{ gridTemplateColumns: '2fr 1fr 1fr auto', alignItems: 'end', marginBottom: 18 }}>
        <input type="hidden" name="id" value={b.id} />
        <label className="campo">Título<input className="input" name="titulo" defaultValue={b.titulo} /></label>
        <label className="campo">Cliente<select className="sel" name="cliente_id" defaultValue={b.cliente_id || ''}><option value="">—</option>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
        <label className="campo">Status<select className="sel" name="status" defaultValue={b.status}><option value="rascunho">Rascunho</option><option value="enviado">Enviado ao cliente</option><option value="respondido">Respondido</option></select></label>
        <button className="btn">Salvar</button>
        <label className="campo" style={{ gridColumn: '1 / -1' }}>Mensagem pro cliente (aparece no topo)<textarea className="area" name="descricao" defaultValue={b.descricao || ''} placeholder="Ex.: Separamos essas ideias pra captação do dia 12. Marca o que você curtiu!" /></label>
      </form>

      {b.resposta_geral && <div className="aviso" style={{ marginBottom: 18 }}><b>Comentário geral do cliente:</b> {b.resposta_geral}</div>}

      {b.itens.length === 0 && <div className="vazio">Board vazio. Abra uma ref no <Link className="laranja" href="/refs">banco</Link> e use “Adicionar ao board”, ou peça pro Claude montar.</div>}
      <div className="coluna" style={{ gap: 14 }}>
        {b.itens.map((it, i) => {
          const [cls, rot] = DEC[it.decisao] || DEC.pendente
          return (
            <div key={it.id} className="cartao grade" style={{ gridTemplateColumns: '120px 1fr auto', alignItems: 'start' }}>
              <Link href={`/refs/${it.ref.id}`}>{it.ref.thumb_url ? <img src={it.ref.thumb_url} alt="" style={{ width: 120, borderRadius: 10, display: 'block' }} /> : <div className="vazio" style={{ padding: 20 }}>{it.ref.plataforma}</div>}</Link>
              <div className="coluna">
                <div className="linha"><b>{i + 1}. {it.ref.titulo || it.ref.url}</b><span className={'chip ' + cls}>{rot}</span></div>
                {it.comentario_cliente && <div className="aviso"><b>Cliente:</b> {it.comentario_cliente}</div>}
                <form action={salvarItemBoard} className="linha" style={{ flexWrap: 'nowrap' }}>
                  <input type="hidden" name="item_id" value={it.id} /><input type="hidden" name="board_id" value={b.id} />
                  <input className="input" name="nota_lumo" defaultValue={it.nota_lumo || ''} placeholder="Como a gente faria pro cliente (aparece pra ele)" />
                  <button className="btn peq">Salvar</button>
                </form>
              </div>
              <div className="coluna" style={{ gap: 6 }}>
                <Acao acao={moverItemBoard} args={[b.id, it.id, -1]} rotulo="↑" />
                <Acao acao={moverItemBoard} args={[b.id, it.id, 1]} rotulo="↓" />
                <Acao acao={removerItemBoard} args={[it.id, b.id]} rotulo="✕" className="btn peq perigo" />
              </div>
            </div>
          )
        })}
      </div>
      <div className="linha mt" style={{ justifyContent: 'space-between' }}>
        {aprovados > 0 ? <Link href={`/captacao/nova?board=${b.id}`} className="btn prim">Montar captação com as aprovadas →</Link> : <span />}
        <Acao acao={apagarBoard} args={[b.id]} rotulo="Apagar board" confirmar="Apagar esse board?" className="btn peq fantasma perigo" />
      </div>
    </>
  )
}
