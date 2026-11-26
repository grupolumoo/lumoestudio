import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { obterRef, listarClientes, listarBoards } from '@/lib/dados'
import Embed from '@/components/Embed'
import { Acao, Upload } from '@/components/Cliente'
import { alternarFavorita, mudarStatusRef, apagarRef, definirMidia, addRefBoard, novoBoard } from '../../acoes'
import { VIABILIDADES, dataBR } from '@/lib/util'

function Par({ k, v }) {
  if (!v) return null
  return <div className="par"><span>{k}</span><span>{v}</span></div>
}

export default async function Ref({ params }) {
  const { id } = await params
  const db = await supabaseServer()
  const [r, clientes, boards] = await Promise.all([obterRef(db, id), listarClientes(db, { incluir_inativos: true }), listarBoards(db)])
  if (!r) notFound()
  const nomes = Object.fromEntries(clientes.map((c) => [c.id, c]))
  const rec = r.receita || {}
  const matches = [...(r.clientes_match || [])].sort((a, b) => (b.nota || 0) - (a.nota || 0))
  return (
    <>
      <div className="linha entre" style={{ marginBottom: 18 }}>
        <Link href="/refs" className="chip">← banco de refs</Link>
        <div className="linha">
          <Acao acao={alternarFavorita} args={[r.id, !r.favorita]} rotulo={r.favorita ? '★ Favorita' : '☆ Favoritar'} className={'btn peq' + (r.favorita ? ' prim' : '')} />
          <Link href={`/refs/${r.id}/editar`} className="btn peq">Editar</Link>
          {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="btn peq">Abrir original ↗</a>}
          {r.status !== 'arquivada'
            ? <Acao acao={mudarStatusRef} args={[r.id, 'arquivada']} rotulo="Arquivar" className="btn peq fantasma" />
            : <Acao acao={mudarStatusRef} args={[r.id, 'processada']} rotulo="Desarquivar" className="btn peq fantasma" />}
          <Acao acao={apagarRef} args={[r.id]} rotulo="Apagar" confirmar="Apagar essa referência de vez?" className="btn peq fantasma perigo" />
        </div>
      </div>

      <div className="detalhe">
        <div className="coluna" style={{ gap: 12 }}>
          <div className="embed-box"><Embed url={r.url} plataforma={r.plataforma} thumb={r.thumb_url} midia={r.midia_url} /></div>
          <div className="linha">
            <Upload refId={r.id} campo="thumb_url" rotulo="Subir capa/print" aceitar="image/*" salvar={definirMidia} />
            <Upload refId={r.id} campo="midia_url" rotulo="Subir vídeo" aceitar="video/*" salvar={definirMidia} />
          </div>
          {r.thumb_url && r.midia_url && <img src={r.thumb_url} alt="" style={{ width: 120, borderRadius: 10 }} />}
        </div>

        <div>
          <div className="chips" style={{ marginBottom: 10 }}>
            <span className="chip acao">{r.plataforma}{r.tipo ? ' · ' + r.tipo : ''}</span>
            {r.status === 'caixa' && <span className="chip media">esperando análise</span>}
            {r.viabilidade && <span className={'chip ' + r.viabilidade}>{VIABILIDADES[r.viabilidade]}</span>}
            {r.autor && <span className="chip">{r.autor}</span>}
            <span className="chip">salva {dataBR(r.criado_em)}{r.salvo_por ? ' por ' + r.salvo_por : ''}</span>
          </div>
          <h1 style={{ fontSize: 26 }}>{r.titulo || 'Sem título'}</h1>
          {r.gancho && <p style={{ fontSize: 17, fontStyle: 'italic', color: 'var(--acao)', margin: '12px 0' }}>“{r.gancho}”</p>}
          {r.nota && <div className="aviso" style={{ marginTop: 10 }}><b>Por que salvou:</b> {r.nota}</div>}

          <div className="secao">
            <Par k="Resumo" v={r.resumo} />
            <Par k="Por que funciona" v={r.por_que_funciona} />
            <Par k="Formato" v={r.formato} />
            <Par k="Câmera" v={r.estilo_camera} />
            <Par k="Duração" v={r.duracao_seg ? r.duracao_seg + 's' : null} />
            <Par k="Trilha" v={r.trilha} />
            <Par k="Viabilidade" v={r.viabilidade_motivo} />
            <Par k="Nichos" v={(r.nichos || []).join(', ')} />
            <Par k="Tags" v={(r.tags || []).map((t) => '#' + t).join('  ')} />
            {!r.resumo && <p className="sub">Ainda não analisada. Peça no Claude: “processa a caixa do Lumo Estúdio”.</p>}
          </div>

          {(rec.takes?.length > 0 || rec.equipamento?.length > 0) && (
            <div className="secao">
              <h2>Receita de gravação</h2>
              <div className="chips" style={{ marginBottom: 10 }}>
                {rec.tempo_estimado_min && <span className="chip acao">~{rec.tempo_estimado_min} min no set</span>}
                {rec.pessoas && <span className="chip">👤 {rec.pessoas}</span>}
                {rec.locacao && <span className="chip">📍 {rec.locacao}</span>}
                {(rec.equipamento || []).map((e) => <span key={e} className="chip">{e}</span>)}
                {(rec.props || []).map((e) => <span key={e} className="chip">🎒 {e}</span>)}
              </div>
              {(rec.takes || []).map((t, i) => (
                <div className="take" key={i}>
                  <span className="n">{t.ordem || i + 1}</span>
                  <span>{t.descricao}{t.enquadramento && <><br /><small style={{ color: 'var(--suave)' }}>{t.enquadramento}</small></>}</span>
                  <span className="chip">{t.duracao_seg ? t.duracao_seg + 's' : ''}</span>
                </div>
              ))}
            </div>
          )}

          {matches.length > 0 && (
            <div className="secao">
              <h2>Combina com</h2>
              {matches.map((m) => (
                <Link key={m.cliente_id} href={`/clientes/${m.cliente_id}`} className="linha" style={{ padding: '8px 0', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                  <span className="chip acao" style={{ minWidth: 48, justifyContent: 'center' }}>{m.nota}/10</span>
                  <span><b>{nomes[m.cliente_id]?.nome || 'cliente removido'}</b><br /><small style={{ color: 'var(--suave)' }}>{m.motivo}</small></span>
                </Link>
              ))}
            </div>
          )}

          <div className="secao">
            <h2>Usar essa ref</h2>
            <div className="grade g2">
              <form action={addRefBoard} className="coluna">
                <input type="hidden" name="ref_id" value={r.id} />
                <select className="sel" name="board_id" required defaultValue="">
                  <option value="" disabled>Colocar num board existente…</option>
                  {boards.map((b) => <option key={b.id} value={b.id}>{b.titulo}{b.cliente ? ' · ' + b.cliente.nome : ''}</option>)}
                </select>
                <button className="btn">Adicionar ao board</button>
              </form>
              <form action={novoBoard} className="coluna">
                <input type="hidden" name="ref_id" value={r.id} />
                <div className="linha" style={{ flexWrap: 'nowrap' }}>
                  <input className="input" name="titulo" placeholder="Nome do board novo" required />
                  <select className="sel" name="cliente_id" defaultValue={matches[0]?.cliente_id || ''} style={{ maxWidth: 160 }}>
                    <option value="">Cliente</option>
                    {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </div>
                <button className="btn">Criar board com ela</button>
              </form>
            </div>
            <Link href={`/captacao/nova?ref=${r.id}`} className="btn prim mt">Montar captação a partir dela →</Link>
          </div>

          {r.transcricao && (
            <details className="secao">
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Transcrição</summary>
              <p style={{ whiteSpace: 'pre-wrap', color: 'var(--suave)' }}>{r.transcricao}</p>
            </details>
          )}
        </div>
      </div>
    </>
  )
}
