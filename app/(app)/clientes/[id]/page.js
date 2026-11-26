import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { obterCliente, buscarRefs, listarBoards, listarCaptacoes, listarEntregas, listarCarrosseis } from '@/lib/dados'
import RefCard from '@/components/RefCard'
import { igUsuario, dataBR } from '@/lib/util'

const ABAS = [['ficha', 'Ficha'], ['entregas', 'Entregas'], ['refs', 'Refs que combinam'], ['instagram', 'Instagram'], ['boards', 'Boards'], ['captacoes', 'Captações'], ['carrosseis', 'Carrosséis']]

function num(n) { return n == null || n === '' ? '—' : Number(n).toLocaleString('pt-BR') }

function Bloco({ t, v }) {
  if (!v) return null
  return <div className="cartao"><h3 style={{ color: 'var(--suave)', fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase' }}>{t}</h3><div style={{ whiteSpace: 'pre-wrap' }}>{v}</div></div>
}

export default async function Cliente({ params, searchParams }) {
  const { id } = await params
  const sp = await searchParams
  const aba = sp.aba || 'ficha'
  const db = await supabaseServer()
  const c = await obterCliente(db, id)
  if (!c) notFound()
  const ig = igUsuario(c.instagram)
  const m = c.manual || {}
  let conteudo = null

  if (aba === 'ficha') {
    conteudo = (
      <div className="grade g2">
        <Bloco t="Posicionamento" v={c.posicionamento} />
        <Bloco t="Tom de voz" v={c.tom_de_voz} />
        <Bloco t="Público" v={c.publico} />
        <Bloco t="Entregas do contrato" v={c.entregas} />
        {(m.cores?.length > 0 || m.fontes?.length > 0) && (
          <div className="cartao">
            <h3 style={{ color: 'var(--suave)', fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase' }}>Manual</h3>
            <div className="linha">{(m.cores || []).map((cor) => <span key={cor} className="chip"><span style={{ width: 12, height: 12, borderRadius: 4, background: cor, display: 'inline-block' }} />{cor}</span>)}</div>
            {m.fontes?.length > 0 && <p style={{ marginBottom: 0 }}>Fontes: {m.fontes.join(', ')}</p>}
          </div>
        )}
        {Object.keys(c.metas || {}).length > 0 && <Bloco t="Metas do mês" v={Object.entries(c.metas).map(([k, v]) => `${v} ${k}`).join(' · ')} />}
        {(c.concorrentes || []).length > 0 && (
          <div className="cartao">
            <h3 style={{ color: 'var(--suave)', fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase' }}>Concorrentes</h3>
            {c.concorrentes.map((x, i) => (
              <div key={i} style={{ padding: '6px 0', borderTop: i ? '1px solid var(--linha)' : 0 }}>
                <b>{x.nome}</b>{x.instagram && <> · <a className="laranja" href={`https://www.instagram.com/${String(x.instagram).replace(/^@/, '')}/`} target="_blank" rel="noreferrer">{x.instagram}</a></>}
                {x.obs && <div style={{ fontSize: 12, color: 'var(--suave)' }}>{x.obs}</div>}
              </div>
            ))}
          </div>
        )}
        <Bloco t="Regras da marca" v={m.regras} />
        <Bloco t="Não fazer" v={m.nao_fazer} />
        <Bloco t="Acessos" v={c.acessos} />
        <Bloco t="Anotações" v={c.notas} />
        {!c.posicionamento && !c.tom_de_voz && !c.entregas && <div className="vazio">Ficha vazia. <Link className="laranja" href={`/clientes/${c.id}/editar`}>Preencher agora</Link> ou peça pro Claude montar a partir do Instagram e do Drive.</div>}
      </div>
    )
  } else if (aba === 'entregas') {
    const ent = await listarEntregas(db, { cliente_id: c.id })
    const comMetrica = ent.filter((e) => e.metricas && Object.keys(e.metricas).length)
    conteudo = ent.length ? (
      <>
        {comMetrica.length > 0 && <p className="sub" style={{ marginTop: -8, marginBottom: 14 }}>★ = acima da média do cliente. Use os destaques como referência do que funciona pra ele.</p>}
        <table className="tabela">
          <thead><tr><th></th><th>Entrega</th><th>Tipo</th><th>Quando</th><th>Alcance</th><th>Engaj.</th><th>Salvos</th><th></th></tr></thead>
          <tbody>
            {ent.map((e) => (
              <tr key={e.id}>
                <td style={{ width: 56 }}>{e.thumb_url ? <img src={e.thumb_url} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6 }} /> : null}</td>
                <td><b>{e.destaque ? '★ ' : ''}{e.titulo}</b>{e.legenda && <div style={{ fontSize: 12, color: 'var(--suave)', maxWidth: 460, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.legenda}</div>}</td>
                <td><span className="chip">{e.tipo || '—'}</span></td>
                <td style={{ color: 'var(--suave)', whiteSpace: 'nowrap' }}>{dataBR(e.publicado_em || e.mes)}</td>
                <td>{num(e.metricas?.alcance ?? e.metricas?.views)}</td>
                <td>{num(e.metricas?.engajamento ?? ((e.metricas?.curtidas || 0) + (e.metricas?.comentarios || 0) || null))}</td>
                <td>{num(e.metricas?.salvos)}</td>
                <td className="linha" style={{ flexWrap: 'nowrap' }}>
                  {e.link && <a className="btn peq" href={e.link} target="_blank" rel="noreferrer">Post ↗</a>}
                  {e.drive_url && <a className="btn peq" href={e.drive_url} target="_blank" rel="noreferrer">Drive ↗</a>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    ) : <div className="vazio">Nada ainda. Peça pro Claude: “puxa do mLabs e do Drive as entregas de {c.nome} no Lumo Estúdio”.</div>
  } else if (aba === 'carrosseis') {
    const cs = await listarCarrosseis(db, { cliente_id: c.id })
    conteudo = (
      <div className="coluna">
        <Link href={`/carrossel?cliente=${c.id}`} className="btn prim" style={{ alignSelf: 'flex-start' }}>+ Novo carrossel</Link>
        {cs.map((k) => (
          <Link key={k.id} href={`/carrossel/${k.id}`} className="cartao linha entre">
            <span><b>{k.titulo}</b><br /><small style={{ color: 'var(--suave)' }}>{(k.slides || []).length} slides · {dataBR(k.atualizado_em)}</small></span>
            <span className="chip">{k.status}</span>
          </Link>
        ))}
        {!cs.length && <div className="vazio">Nenhum carrossel ainda.</div>}
      </div>
    )
  } else if (aba === 'refs') {
    const { refs } = await buscarRefs(db, { cliente_id: c.id, limite: 120 })
    conteudo = refs.length
      ? <div className="mural">{refs.map((r) => <RefCard key={r.id} r={r} />)}</div>
      : <div className="vazio">Nenhuma ref ligada a esse cliente ainda. Quando o Claude processar a caixa, ele dá nota de encaixe pra cada cliente.</div>
  } else if (aba === 'instagram') {
    conteudo = ig ? (
      <div className="grade" style={{ gridTemplateColumns: 'minmax(320px, 540px) 1fr' }}>
        <div className="embed-box" style={{ position: 'static' }}><iframe src={`https://www.instagram.com/${ig}/embed`} style={{ height: 760 }} /></div>
        <div className="coluna">
          <a className="btn" href={`https://www.instagram.com/${ig}/`} target="_blank" rel="noreferrer">Abrir @{ig} no Instagram ↗</a>
          <p className="sub">Pra ver métricas, posts que mais performaram e concorrentes, peça pro Claude: “puxa do mLabs o desempenho de {c.nome}”.</p>
        </div>
      </div>
    ) : <div className="vazio">Sem Instagram cadastrado. <Link className="laranja" href={`/clientes/${c.id}/editar`}>Adicionar</Link></div>
  } else if (aba === 'boards') {
    const boards = await listarBoards(db, { cliente_id: c.id })
    conteudo = (
      <div className="coluna">
        <Link href={`/boards?cliente=${c.id}`} className="btn prim" style={{ alignSelf: 'flex-start' }}>+ Novo board pra {c.nome}</Link>
        {boards.map((b) => (
          <Link key={b.id} href={`/boards/${b.id}`} className="cartao linha entre">
            <span><b>{b.titulo}</b><br /><small style={{ color: 'var(--suave)' }}>{b.board_itens?.[0]?.count || 0} refs · {dataBR(b.criado_em)}</small></span>
            <span className="chip">{b.status}</span>
          </Link>
        ))}
        {!boards.length && <div className="vazio">Nenhum board ainda.</div>}
      </div>
    )
  } else if (aba === 'captacoes') {
    const caps = await listarCaptacoes(db, { cliente_id: c.id })
    conteudo = (
      <div className="coluna">
        <Link href={`/captacao/nova?cliente=${c.id}`} className="btn prim" style={{ alignSelf: 'flex-start' }}>+ Nova captação</Link>
        {caps.map((k) => (
          <Link key={k.id} href={`/captacao/${k.id}`} className="cartao linha entre">
            <span><b>{k.titulo}</b><br /><small style={{ color: 'var(--suave)' }}>{dataBR(k.data) || 'sem data'} · {(k.blocos || []).length} cenas</small></span>
            <span className="chip">{k.status}</span>
          </Link>
        ))}
        {!caps.length && <div className="vazio">Nenhuma captação ainda.</div>}
      </div>
    )
  }

  return (
    <>
      <div className="topo-pagina">
        <div className="cliente-card">
          <span className="avatar" style={{ background: c.cor || 'var(--acao)', width: 64, height: 64, fontSize: 26, borderRadius: 18 }}>{c.nome.slice(0, 1).toUpperCase()}</span>
          <div>
            <div className="sobre">{[c.nicho, c.cidade].filter(Boolean).join(' · ') || 'Cliente'}</div>
            <h1>{c.nome}</h1>
          </div>
        </div>
        <div className="linha">
          {ig && <a className="btn" href={`https://www.instagram.com/${ig}/`} target="_blank" rel="noreferrer">@{ig}</a>}
          {c.drive_url && <a className="btn" href={c.drive_url} target="_blank" rel="noreferrer">Drive ↗</a>}
          {c.site && <a className="btn" href={c.site} target="_blank" rel="noreferrer">Site ↗</a>}
          <Link className="btn prim" href={`/clientes/${c.id}/editar`}>Editar ficha</Link>
        </div>
      </div>
      <nav className="abas">
        {ABAS.map(([k, l]) => <Link key={k} href={`/clientes/${c.id}?aba=${k}`} className={aba === k ? 'ativo' : ''}>{l}</Link>)}
      </nav>
      {conteudo}
    </>
  )
}
