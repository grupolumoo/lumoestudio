'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

// Aprovação de um vídeo no link público: salva na hora e leva pro próximo.
export function AprovarVideo({ token, blocoId, inicial, proximo, responder }) {
  const router = useRouter()
  const [decisao, setDecisao] = useState(inicial?.decisao || 'pendente')
  const [comentario, setComentario] = useState(inicial?.comentario || '')
  const [msg, setMsg] = useState(null)
  const [p, start] = useTransition()

  const enviar = (d) => start(async () => {
    setMsg(null)
    if (d === 'ajustar' && !comentario.trim()) { setDecisao('ajustar'); setMsg({ erro: 'Conta pra gente o que você quer mudar 👇' }); return }
    const r = await responder(token, blocoId, d, comentario)
    if (r?.erro) { setMsg({ erro: r.erro }); return }
    setDecisao(d)
    setMsg({ ok: d === 'aprovado' ? 'Aprovado ✓' : 'Ajuste enviado ✓' })
    if (proximo) setTimeout(() => router.push(proximo), 700)
    else router.refresh()
  })

  return (
    <div className="cartao coluna rv-aprovar">
      <b>O que achou deste vídeo?</b>
      <div className="decisao">
        <button type="button" disabled={p} className={'btn ' + (decisao === 'aprovado' ? 'on ap' : '')} onClick={() => enviar('aprovado')}>👍 Aprovado</button>
        <button type="button" disabled={p} className={'btn ' + (decisao === 'ajustar' ? 'on aj' : '')} onClick={() => setDecisao('ajustar')}>✏️ Quero ajustar</button>
      </div>
      {(decisao === 'ajustar' || comentario) && (
        <>
          <textarea className="area" value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="O que você quer mudar? Fala, cenário, quem aparece, o texto…" style={{ minHeight: 80 }} />
          <div className="linha">
            <button type="button" className="btn prim" disabled={p} onClick={() => enviar(decisao === 'aprovado' ? 'aprovado' : 'ajustar')}>{p ? 'Enviando…' : 'Enviar comentário'}</button>
          </div>
        </>
      )}
      {msg?.erro && <span style={{ color: 'var(--vermelho)' }}>{msg.erro}</span>}
      {msg?.ok && <span style={{ color: 'var(--verde)', fontWeight: 600 }}>{msg.ok}{proximo ? ' · indo pro próximo…' : ''}</span>}
    </div>
  )
}

export function ComentarioGeral({ token, responder }) {
  const [texto, setTexto] = useState('')
  const [ok, setOk] = useState(false)
  const [erro, setErro] = useState(null)
  const [p, start] = useTransition()
  if (ok) return <div className="aviso" style={{ background: 'var(--verde-fundo)' }}>✓ Recebemos seu comentário. A equipe Lumo já vai ver.</div>
  return (
    <div className="cartao coluna">
      <h2 style={{ margin: 0 }}>Algo mais pra gente saber?</h2>
      <textarea className="area" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Horário, o que tem (ou não tem) na clínica, quem pode aparecer, o que evitar…" />
      {erro && <span style={{ color: 'var(--vermelho)' }}>{erro}</span>}
      <div className="linha"><button className="btn prim" disabled={p} onClick={() => start(async () => { const r = await responder(token, texto); if (r?.ok) setOk(true); else setErro(r?.erro) })}>{p ? 'Enviando…' : 'Enviar pra Lumo'}</button></div>
    </div>
  )
}
