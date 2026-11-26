'use client'
import { useState, useTransition } from 'react'
import Embed from './Embed'

export default function BoardPublico({ token, itens, responder }) {
  const [resp, setResp] = useState(() => Object.fromEntries(itens.map((i) => [i.id, { decisao: i.decisao, comentario: i.comentario_cliente || '' }])))
  const [geral, setGeral] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [p, start] = useTransition()
  const set = (id, k, v) => setResp((r) => ({ ...r, [id]: { ...r[id], [k]: v } }))
  const respondidas = Object.values(resp).filter((r) => r.decisao !== 'pendente').length

  if (enviado) return <div className="cartao" style={{ textAlign: 'center', padding: 50 }}><div className="numero laranja">✓</div><h2 style={{ marginTop: 14 }}>Recebemos sua resposta!</h2><p className="sub" style={{ margin: '0 auto' }}>A equipe Lumo já vai ver. Pode fechar esta página.</p></div>

  return (
    <>
      {itens.map((it, i) => (
        <div className="item" key={it.id}>
          <div className="embed-box" style={{ position: 'static' }}><Embed url={it.ref.url} plataforma={it.ref.plataforma} thumb={it.ref.thumb_url} midia={it.ref.midia_url} /></div>
          <div className="coluna" style={{ gap: 14 }}>
            <div className="sobre">Ideia {i + 1} de {itens.length}</div>
            <h2 style={{ fontSize: 22, margin: 0 }}>{it.ref.titulo || 'Referência'}</h2>
            {it.nota_lumo && <div className="aviso"><b>Como faríamos pra você:</b> {it.nota_lumo}</div>}
            {!it.nota_lumo && it.ref.resumo && <p className="sub" style={{ margin: 0 }}>{it.ref.resumo}</p>}
            <div className="decisao">
              <button type="button" className={'btn ' + (resp[it.id].decisao === 'aprovado' ? 'on ap' : '')} onClick={() => set(it.id, 'decisao', 'aprovado')}>👍 Curti</button>
              <button type="button" className={'btn ' + (resp[it.id].decisao === 'reprovado' ? 'on rp' : '')} onClick={() => set(it.id, 'decisao', 'reprovado')}>👎 Não é a nossa cara</button>
            </div>
            <textarea className="area" placeholder="Algum comentário? (opcional)" value={resp[it.id].comentario} onChange={(e) => set(it.id, 'comentario', e.target.value)} style={{ minHeight: 70 }} />
          </div>
        </div>
      ))}
      <div className="cartao mt coluna">
        <h2>Algo mais pra gente saber?</h2>
        <textarea className="area" value={geral} onChange={(e) => setGeral(e.target.value)} placeholder="Datas, ideias, o que você quer evitar…" />
        <div className="linha entre">
          <span style={{ color: 'var(--suave)' }}>{respondidas} de {itens.length} respondidas</span>
          <button className="btn prim" disabled={p} onClick={() => start(async () => { const r = await responder(token, resp, geral); if (r?.ok) setEnviado(true) })}>{p ? 'Enviando…' : 'Enviar resposta pra Lumo'}</button>
        </div>
      </div>
    </>
  )
}
