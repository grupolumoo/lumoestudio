'use client'
import { useEffect, useRef, useState } from 'react'

// Logo oficial da Lumo (o mesmo do portal de propostas). Se não carregar, cai no anel + nome.
export default function Logo({ sub = 'Estúdio', grande = false }) {
  const [falhou, setFalhou] = useState(false)
  const img = useRef(null)
  useEffect(() => {
    const el = img.current
    if (el && el.complete && el.naturalWidth === 0) setFalhou(true)
  }, [])
  return (
    <span className="marca-lumo">
      {!falhou ? (
        <img ref={img} src="https://propostaslumo.netlify.app/lumo-logo.png" alt="" onError={() => setFalhou(true)} style={{ height: grande ? 40 : 30 }} />
      ) : (
        <><span className="ponto" /><b>LUMO</b></>
      )}
      {sub && <small>{sub}</small>}
    </span>
  )
}
