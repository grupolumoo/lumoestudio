'use client'
import { useActionState, useState, useTransition } from 'react'
import { supabaseBrowser } from '@/lib/supabase/browser'

export function Copiar({ texto, rotulo = 'Copiar', className = 'btn peq' }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" className={className} onClick={async () => {
      try { await navigator.clipboard.writeText(texto) } catch {}
      setOk(true); setTimeout(() => setOk(false), 1500)
    }}>{ok ? 'Copiado ✓' : rotulo}</button>
  )
}

export function ColarForm({ acao }) {
  const [estado, enviar, pendente] = useActionState(acao, null)
  return (
    <form action={enviar} className="coluna" key={estado?.ok || 'f'}>
      <textarea className="area" name="links" placeholder="Cola aqui um ou vários links: Reels, TikTok, Pinterest, Behance, YouTube, anúncio… (um por linha ou tudo junto)" autoFocus required />
      <div className="linha">
        <input className="input" name="nota" placeholder="Por que salvou? (opcional) Ex.: gancho bom pra Kavia" style={{ flex: 1, minWidth: 220 }} />
        <button className="btn prim" disabled={pendente}>{pendente ? 'Salvando…' : 'Salvar na caixa'}</button>
      </div>
      {estado?.erro && <div className="aviso">{estado.erro}</div>}
      {estado?.ok && <div className="aviso" style={{ borderColor: 'rgba(62,207,142,.4)', background: 'rgba(62,207,142,.08)' }}>✓ {estado.ok}</div>}
    </form>
  )
}

export function Acao({ acao, args = [], rotulo, confirmar, className = 'btn peq' }) {
  const [p, start] = useTransition()
  return (
    <button type="button" className={className} disabled={p} onClick={() => {
      if (confirmar && !window.confirm(confirmar)) return
      start(() => acao(...args))
    }}>{p ? '…' : rotulo}</button>
  )
}

export function Upload({ refId, campo, rotulo, aceitar, salvar }) {
  const [p, setP] = useState(false)
  const [erro, setErro] = useState(null)
  return (
    <label className="btn peq" style={{ cursor: 'pointer' }}>
      {p ? 'Enviando…' : rotulo}
      <input type="file" accept={aceitar} hidden onChange={async (e) => {
        const arq = e.target.files?.[0]
        if (!arq) return
        setP(true); setErro(null)
        try {
          const db = supabaseBrowser()
          const ext = arq.name.split('.').pop()
          const caminho = `refs/${refId}/${campo}-${Date.now()}.${ext}`
          const { error } = await db.storage.from('midia').upload(caminho, arq, { upsert: true, contentType: arq.type })
          if (error) throw error
          const { data } = db.storage.from('midia').getPublicUrl(caminho)
          await salvar(refId, campo, data.publicUrl)
        } catch (err) { setErro(err.message) }
        setP(false)
      }} />
      {erro && <span style={{ color: 'var(--vermelho)' }}> {erro}</span>}
    </label>
  )
}
