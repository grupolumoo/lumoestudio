'use client'
import Slide, { estiloDoCliente } from './Slide'

export default function MiniCarrossel({ carrossel, cliente }) {
  const est = estiloDoCliente(cliente, carrossel.estilo || {})
  const s = (carrossel.slides || [])[0]
  if (!s) return <div className="vazio">vazio</div>
  return (
    <div style={{ display: 'flex', justifyContent: 'center', background: 'var(--fundo)', borderRadius: 10, padding: 8 }}>
      <Slide slide={s} indice={0} total={carrossel.slides.length} formato={carrossel.formato} est={est} escala={0.2} />
    </div>
  )
}
