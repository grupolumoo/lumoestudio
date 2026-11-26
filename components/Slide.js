'use client'
// Renderiza um slide de carrossel no tamanho real (1080 px de largura),
// usando o manual de marca do cliente. Serve pra prévia e pra exportar PNG.

export const FORMATOS = {
  '4:5': { w: 1080, h: 1350, nome: 'Feed 4:5' },
  '1:1': { w: 1080, h: 1080, nome: 'Quadrado 1:1' },
  '9:16': { w: 1080, h: 1920, nome: 'Story/Reels 9:16' },
}

export const LAYOUTS = {
  capa: 'Capa',
  texto: 'Título + texto',
  lista: 'Lista numerada',
  numero: 'Número gigante',
  citacao: 'Citação',
  imagem: 'Foto de fundo',
  cta: 'Chamada final (CTA)',
}

function luminancia(hex = '#000') {
  const h = hex.replace('#', '')
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (fundo) => (luminancia(fundo) > 0.45 ? '#111111' : '#FFFFFF')
const razao = (a, b) => { const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
// escolhe, entre as cores da marca, a que mais aparece sobre o fundo
function melhorDestaque(cands, fundo, preferida) {
  if (preferida && razao(preferida, fundo) >= 3) return preferida
  const ok = cands.filter((c) => razao(c, fundo) >= 3).sort((a, b) => razao(b, fundo) - razao(a, fundo))
  return ok[0] || (luminancia(fundo) < 0.3 ? '#FF7A47' : '#C2410C')
}

// Monta a paleta a partir do manual do cliente (ou da Lumo, se não tiver)
export function estiloDoCliente(cliente, estiloCarrossel = {}) {
  const m = cliente?.manual || {}
  const cores = (m.cores || []).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c))
  const escuros = cores.filter((c) => luminancia(c) < 0.2)
  const claros = cores.filter((c) => luminancia(c) > 0.7)
  const vivos = cores.filter((c) => luminancia(c) >= 0.08 && luminancia(c) <= 0.7)
  const base = {
    escuro: escuros[0] || '#0d0b0a',
    claro: claros[0] || '#F4EFEA',
    destaque: (cliente?.cor && cliente.cor.toUpperCase() !== '#FF5D21' ? cliente.cor : null) || vivos[0] || cliente?.cor || '#FF5D21',
    fonte_titulo: m.fontes?.[0] || 'Inter Tight',
    fonte_texto: m.fontes?.[1] || m.fontes?.[0] || 'Montserrat',
    assinatura: cliente?.instagram ? '@' + String(cliente.instagram).replace(/^@/, '').replace(/.*instagram\.com\//, '').replace(/\/.*/, '') : (cliente?.nome || ''),
  }
  const final = { ...base, ...estiloCarrossel }
  const cands = [final.destaque, ...vivos, ...cores.filter((c) => luminancia(c) > 0.03 && luminancia(c) < 0.85)].filter(Boolean)
  final.destaque_escuro = melhorDestaque(cands, final.escuro, final.destaque)
  final.destaque_claro = melhorDestaque(cands, final.claro, final.destaque)
  return final
}

export function urlFontes(est) {
  const fams = [...new Set([est.fonte_titulo, est.fonte_texto].filter(Boolean))]
  return 'https://fonts.googleapis.com/css2?' + fams.map((f) => 'family=' + encodeURIComponent(f).replace(/%20/g, '+') + ':wght@400;600;700;800;900').join('&') + '&display=swap'
}

export default function Slide({ slide, indice = 0, total = 1, formato = '4:5', est, escala = 1, refNo }) {
  const { w, h } = FORMATOS[formato] || FORMATOS['4:5']
  const modo = slide.fundo === 'escuro' || slide.fundo === 'claro' ? slide.fundo : (slide.layout === 'capa' || slide.layout === 'cta' || indice % 2 === 0 ? 'escuro' : 'claro')
  const fundo = slide.layout === 'imagem' ? '#000' : modo === 'escuro' ? est.escuro : est.claro
  const cor = slide.layout === 'imagem' ? '#fff' : contraste(fundo)
  const suave = cor === '#FFFFFF' ? 'rgba(255,255,255,.72)' : 'rgba(17,17,17,.68)'
  est = { ...est, destaque: slide.layout === 'imagem' || modo === 'escuro' ? est.destaque_escuro || est.destaque : est.destaque_claro || est.destaque }
  const ft = `'${est.fonte_titulo}', 'Inter Tight', sans-serif`
  const fx = `'${est.fonte_texto}', 'Montserrat', sans-serif`
  const pad = 96
  const alto = h > 1500

  const Titulo = ({ t, tam = 92, style = {} }) => {
    // palavras entre *asteriscos* ficam na cor de destaque
    const partes = String(t || '').split(/(\*[^*]+\*)/g)
    return (
      <h2 style={{ fontFamily: ft, fontWeight: 900, fontSize: tam, lineHeight: 1.02, letterSpacing: '-0.035em', margin: 0, color: cor, whiteSpace: 'pre-wrap', ...style }}>
        {partes.map((p, i) => (p.startsWith('*') && p.endsWith('*') ? <span key={i} style={{ color: est.destaque }}>{p.slice(1, -1)}</span> : p))}
      </h2>
    )
  }
  const Texto = ({ t, tam = 40, style = {} }) => (
    <p style={{ fontFamily: fx, fontSize: tam, lineHeight: 1.38, margin: 0, color: suave, whiteSpace: 'pre-wrap', fontWeight: 500, ...style }}>{t}</p>
  )

  let miolo
  switch (slide.layout) {
    case 'capa':
      miolo = (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', gap: 36 }}>
          <div style={{ width: 120, height: 120, borderRadius: '50%', border: `16px solid ${est.destaque}`, marginBottom: 'auto' }} />
          <Titulo t={slide.titulo} tam={alto ? 132 : 118} />
          {slide.texto && <Texto t={slide.texto} tam={44} />}
          <div style={{ fontFamily: fx, fontSize: 30, fontWeight: 700, color: est.destaque, letterSpacing: '.08em' }}>ARRASTA PRO LADO →</div>
        </div>
      )
      break
    case 'lista':
      miolo = (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', gap: 44 }}>
          <Titulo t={slide.titulo} tam={76} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
            {(slide.itens || []).filter(Boolean).map((it, i) => (
              <div key={i} style={{ display: 'flex', gap: 30, alignItems: 'flex-start' }}>
                <span style={{ flex: 'none', width: 68, height: 68, borderRadius: '50%', background: est.destaque, color: contraste(est.destaque), fontFamily: ft, fontWeight: 900, fontSize: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
                <Texto t={it} tam={40} style={{ color: cor, paddingTop: 8 }} />
              </div>
            ))}
          </div>
        </div>
      )
      break
    case 'numero':
      miolo = (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', gap: 24 }}>
          <div style={{ fontFamily: ft, fontWeight: 900, fontSize: alto ? 380 : 330, lineHeight: 0.9, letterSpacing: '-0.05em', color: est.destaque }}>{slide.numero || '5'}</div>
          <Titulo t={slide.titulo} tam={80} />
          {slide.texto && <Texto t={slide.texto} />}
        </div>
      )
      break
    case 'citacao':
      miolo = (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', gap: 40 }}>
          <div style={{ fontFamily: ft, fontWeight: 900, fontSize: 260, lineHeight: 0.6, color: est.destaque, height: 120 }}>“</div>
          <Titulo t={slide.texto} tam={70} style={{ fontWeight: 800 }} />
          {slide.titulo && <Texto t={'— ' + slide.titulo} tam={36} style={{ fontWeight: 700 }} />}
        </div>
      )
      break
    case 'imagem':
      miolo = (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', gap: 28, position: 'relative', zIndex: 2 }}>
          <Titulo t={slide.titulo} tam={96} />
          {slide.texto && <Texto t={slide.texto} style={{ color: 'rgba(255,255,255,.85)' }} />}
        </div>
      )
      break
    case 'cta':
      miolo = (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', gap: 44 }}>
          <Titulo t={slide.titulo || 'Gostou? *Salva* e manda pra quem precisa.'} tam={96} />
          {slide.texto && <Texto t={slide.texto} tam={42} />}
          <div style={{ display: 'flex', gap: 22, marginTop: 20 }}>
            {['Salvar', 'Compartilhar', 'Seguir'].map((b) => (
              <span key={b} style={{ fontFamily: fx, fontWeight: 700, fontSize: 30, padding: '18px 34px', borderRadius: 999, border: `3px solid ${est.destaque}`, color: cor }}>{b}</span>
            ))}
          </div>
        </div>
      )
      break
    default:
      miolo = (
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', gap: 40 }}>
          <div style={{ width: 90, height: 10, background: est.destaque, borderRadius: 10 }} />
          <Titulo t={slide.titulo} tam={84} />
          {slide.texto && <Texto t={slide.texto} tam={42} />}
        </div>
      )
  }

  return (
    <div style={{ width: w * escala, height: h * escala, overflow: 'hidden', flex: 'none', borderRadius: escala < 0.5 ? 6 : 0 }}>
      <div ref={refNo} style={{ width: w, height: h, transform: `scale(${escala})`, transformOrigin: 'top left', position: 'relative', background: fundo, overflow: 'hidden' }}>
        {slide.layout === 'imagem' && slide.imagem && (
          <>
            <img src={slide.imagem} alt="" crossOrigin="anonymous" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,.82) 100%)' }} />
          </>
        )}
        {slide.layout !== 'imagem' && modo === 'escuro' && (
          <div style={{ position: 'absolute', right: -180, top: -180, width: 520, height: 520, borderRadius: '50%', border: `60px solid ${est.destaque}`, opacity: 0.12 }} />
        )}
        <div style={{ position: 'absolute', inset: `${pad}px ${pad}px ${pad + 70}px` }}>{miolo}</div>
        <div style={{ position: 'absolute', left: pad, right: pad, bottom: 56, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: fx, fontSize: 26, fontWeight: 700, letterSpacing: '.14em', color: slide.layout === 'imagem' ? 'rgba(255,255,255,.8)' : suave, textTransform: 'uppercase' }}>
          <span>{est.assinatura}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ width: 12, height: 12, borderRadius: '50%', background: est.destaque }} />
            {indice + 1}/{total}
          </span>
        </div>
      </div>
    </div>
  )
}
