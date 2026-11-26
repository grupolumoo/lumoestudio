'use client'
import { useState, useTransition } from 'react'

export const STATUS = ['ideia', 'roteiro', 'gravado', 'editando', 'aprovado', 'publicado']
const ROT = { ideia: 'Ideia', roteiro: 'Roteiro', gravado: 'Gravado', editando: 'Editando', aprovado: 'Aprovado', publicado: 'Publicado' }

export default function ItemCalendario({ it, mudar, apagar }) {
  const [aberto, setAberto] = useState(false)
  const [p, start] = useTransition()
  return (
    <div style={{ position: 'relative' }}>
      <button type="button" className={'cal-item st-' + it.status} style={{ borderLeftColor: it.cliente?.cor || 'var(--acao)' }} onClick={() => setAberto(!aberto)} title={it.descricao || ''}>
        <small>{it.cliente?.nome} · {it.formato} · {ROT[it.status]}</small>
        {it.titulo}
      </button>
      {aberto && (
        <div className="cartao" style={{ position: 'absolute', zIndex: 20, top: '100%', left: 0, width: 260, padding: 12, boxShadow: 'var(--sombra)' }}>
          <b style={{ fontSize: 13 }}>{it.titulo}</b>
          {it.descricao && <p style={{ fontSize: 12, color: 'var(--suave)', margin: '6px 0' }}>{it.descricao}</p>}
          <div className="chips" style={{ margin: '8px 0' }}>
            {STATUS.map((s) => (
              <button key={s} type="button" className={'chip' + (s === it.status ? ' acao' : '')} style={{ cursor: 'pointer', background: 'none' }} disabled={p}
                onClick={() => start(async () => { await mudar(it.id, { status: s }); setAberto(false) })}>{ROT[s]}</button>
            ))}
          </div>
          <div className="linha entre">
            <input type="date" className="input" style={{ padding: '4px 8px', fontSize: 12, width: 140 }} defaultValue={it.data} onChange={(e) => start(() => mudar(it.id, { data: e.target.value }))} />
            <button type="button" className="btn peq perigo" onClick={() => { if (confirm('Apagar item?')) start(() => apagar(it.id)) }}>✕</button>
          </div>
        </div>
      )}
    </div>
  )
}
