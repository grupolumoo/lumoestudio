'use client'
import { useEffect, useRef, useState } from 'react'
import { dataBR } from '@/lib/util'

const id = () => Math.random().toString(36).slice(2, 10)

export default function ModoSet({ inicial, refs, salvar }) {
  const [c, setC] = useState(inicial)
  const [editar, setEditar] = useState(false)
  const [estado, setEstado] = useState('')
  const primeira = useRef(true)
  const refMap = Object.fromEntries(refs.map((r) => [r.id, r]))

  useEffect(() => {
    if (primeira.current) { primeira.current = false; return }
    setEstado('salvando…')
    const t = setTimeout(async () => {
      await salvar(c.id, { blocos: c.blocos, checklist: c.checklist, status: c.status, notas: c.notas })
      setEstado('salvo ✓')
    }, 700)
    return () => clearTimeout(t)
  }, [c.blocos, c.checklist, c.status, c.notas])

  const takes = c.blocos.flatMap((b) => b.takes)
  const feitos = takes.filter((t) => t.feito).length
  const mudaBloco = (bi, f) => setC((x) => ({ ...x, blocos: x.blocos.map((b, i) => (i === bi ? f(b) : b)) }))
  const mudaTake = (bi, ti, f) => mudaBloco(bi, (b) => ({ ...b, takes: b.takes.map((t, i) => (i === ti ? f(t) : t)) }))

  return (
    <div style={{ maxWidth: 820 }}>
      <div className="sobre" style={{ marginTop: 16 }}>{c.cliente?.nome || 'Captação'} · {dataBR(c.data) || 'sem data'}{c.local ? ' · ' + c.local : ''}</div>
      <h1>{c.titulo}</h1>
      {c.objetivo && <p className="sub">{c.objetivo}</p>}

      <div className="cartao mt coluna" style={{ position: 'sticky', top: 10, zIndex: 5 }}>
        <div className="linha entre">
          <b>{feitos} de {takes.length} takes</b>
          <div className="linha">
            <span style={{ color: 'var(--suave)', fontSize: 12 }}>{estado}</span>
            <select className="sel" value={c.status} onChange={(e) => setC({ ...c, status: e.target.value })} style={{ width: 150, padding: '6px 30px 6px 10px' }}>
              <option value="planejada">Planejada</option><option value="gravando">Gravando</option><option value="concluida">Concluída</option>
            </select>
            <button className="btn peq" onClick={() => setEditar(!editar)}>{editar ? 'Modo set' : 'Editar roteiro'}</button>
          </div>
        </div>
        <div className="barra"><div style={{ width: takes.length ? (feitos / takes.length) * 100 + '%' : 0 }} /></div>
      </div>

      {c.checklist?.length > 0 && (
        <div className="set-bloco mt">
          <h3>Checklist antes de começar</h3>
          {c.checklist.map((k, i) => (
            <div key={i} className={'set-take' + (k.feito ? ' feito' : '')} onClick={() => setC({ ...c, checklist: c.checklist.map((x, j) => (j === i ? { ...x, feito: !x.feito } : x)) })}>
              <span className="caixa-check">{k.feito ? '✓' : ''}</span><span className="txt">{k.item}</span>
            </div>
          ))}
        </div>
      )}

      {c.blocos.map((b, bi) => (
        <div key={b.id} className="set-bloco">
          {editar ? (
            <div className="coluna">
              <div className="linha" style={{ flexWrap: 'nowrap' }}>
                <input className="input" value={b.titulo} onChange={(e) => mudaBloco(bi, (x) => ({ ...x, titulo: e.target.value }))} />
                <button className="btn peq perigo" onClick={() => setC({ ...c, blocos: c.blocos.filter((_, i) => i !== bi) })}>Remover cena</button>
              </div>
              <textarea className="area" placeholder="🎙 Fala (só o que é falado pra câmera)" value={b.fala} onChange={(e) => mudaBloco(bi, (x) => ({ ...x, fala: e.target.value }))} />
              <textarea className="area" style={{ minHeight: 70 }} placeholder="📝 Texto na tela (uma linha por texto, na ordem)" value={(b.tela || []).join('\n')} onChange={(e) => mudaBloco(bi, (x) => ({ ...x, tela: e.target.value.split('\n') }))} />
              <input className="input" placeholder="🔊 Áudio (trilha, som, narração em off)" value={b.audio || ''} onChange={(e) => mudaBloco(bi, (x) => ({ ...x, audio: e.target.value }))} />
              <input className="input" placeholder="Observações (luz, figurino, props)" value={b.obs} onChange={(e) => mudaBloco(bi, (x) => ({ ...x, obs: e.target.value }))} />
              <textarea className="area" style={{ minHeight: 60 }} placeholder="Legenda do post com CTA" value={b.legenda || ''} onChange={(e) => mudaBloco(bi, (x) => ({ ...x, legenda: e.target.value }))} />
              {b.takes.map((t, ti) => (
                <div key={t.id} className="linha" style={{ flexWrap: 'nowrap' }}>
                  <span className="chip">{ti + 1}</span>
                  <input className="input" placeholder="Take" value={t.descricao} onChange={(e) => mudaTake(bi, ti, (x) => ({ ...x, descricao: e.target.value }))} />
                  <input className="input" placeholder="Enquadramento" value={t.enquadramento} onChange={(e) => mudaTake(bi, ti, (x) => ({ ...x, enquadramento: e.target.value }))} style={{ maxWidth: 200 }} />
                  <button className="btn peq" onClick={() => mudaBloco(bi, (x) => ({ ...x, takes: x.takes.filter((_, i) => i !== ti) }))}>✕</button>
                </div>
              ))}
              <button className="btn peq" style={{ alignSelf: 'flex-start' }} onClick={() => mudaBloco(bi, (x) => ({ ...x, takes: [...x.takes, { id: id(), descricao: '', enquadramento: '', duracao_seg: null, feito: false }] }))}>+ Take</button>
            </div>
          ) : (
            <>
              <div className="linha entre">
                <h2 style={{ margin: 0 }}><span className="laranja">{bi + 1}.</span> {b.titulo}</h2>
                {b.referencia_id && refMap[b.referencia_id] && <a href={refMap[b.referencia_id].url} target="_blank" rel="noreferrer" className="chip acao">ver ref ↗</a>}
              </div>
              {b.fala && <p style={{ fontSize: 16, whiteSpace: 'pre-wrap', margin: '10px 0' }}>🎙 {b.fala}</p>}
              {b.tela?.filter(Boolean).length > 0 && (
                <div style={{ margin: '10px 0' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--suave)', marginBottom: 4 }}>📝 TEXTO NA TELA</div>
                  <ol style={{ margin: 0, paddingLeft: 20, fontSize: 15, lineHeight: 1.5 }}>{b.tela.filter(Boolean).map((t, k) => <li key={k}>{t}</li>)}</ol>
                </div>
              )}
              {b.audio && <p style={{ margin: '6px 0', fontSize: 14 }}>🔊 {b.audio}</p>}
              {b.obs && <p style={{ color: 'var(--suave)', margin: '6px 0' }}>{b.obs}</p>}
              {b.takes.map((t, ti) => (
                <div key={t.id} className={'set-take' + (t.feito ? ' feito' : '')} onClick={() => mudaTake(bi, ti, (x) => ({ ...x, feito: !x.feito }))}>
                  <span className="caixa-check">{t.feito ? '✓' : ti + 1}</span>
                  <span className="txt">{t.descricao || 'Take'}{t.enquadramento && <><br /><small style={{ color: 'var(--suave)' }}>{t.enquadramento}{t.duracao_seg ? ' · ' + t.duracao_seg + 's' : ''}</small></>}</span>
                </div>
              ))}
              {!b.takes.length && <p className="sub">Sem takes. Clique em “Editar roteiro”.</p>}
            </>
          )}
        </div>
      ))}

      {editar && <button className="btn" onClick={() => setC({ ...c, blocos: [...c.blocos, { id: id(), titulo: 'Nova cena', referencia_id: null, fala: '', tela: [], audio: '', obs: '', legenda: '', takes: [] }] })}>+ Cena</button>}
      {!c.blocos.length && !editar && <div className="vazio">Sem cenas ainda. Clique em “Editar roteiro” ou peça pro Claude: “monta o roteiro dessa captação”.</div>}

      <div className="set-bloco mt">
        <h3>Anotações do set</h3>
        <textarea className="area" value={c.notas || ''} onChange={(e) => setC({ ...c, notas: e.target.value })} placeholder="O que rolou, o que faltou, ideias que surgiram…" />
      </div>
    </div>
  )
}
