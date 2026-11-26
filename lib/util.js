// Utilitários compartilhados (servidor e navegador)

export const PLATAFORMAS = ['instagram', 'tiktok', 'youtube', 'pinterest', 'behance', 'facebook', 'threads', 'outro']
export const TIPOS = ['reels', 'carrossel', 'post', 'story', 'video', 'short', 'anuncio', 'pin', 'projeto', 'outro']
export const VIABILIDADES = {
  facil: 'Fácil · celular, rápido',
  media: 'Média · precisa planejar',
  dificil: 'Difícil · produção pesada',
}
export const TIPOS_TREND = ['audio', 'formato', 'tema', 'noticia', 'meme']

export function detectarPlataforma(url = '') {
  const u = url.toLowerCase()
  if (u.includes('instagram.com')) return 'instagram'
  if (u.includes('tiktok.com')) return 'tiktok'
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube'
  if (u.includes('pinterest.') || u.includes('pin.it')) return 'pinterest'
  if (u.includes('behance.net')) return 'behance'
  if (u.includes('facebook.com') || u.includes('fb.watch')) return 'facebook'
  if (u.includes('threads.net') || u.includes('threads.com')) return 'threads'
  return 'outro'
}

export function detectarTipo(url = '') {
  const u = url.toLowerCase()
  if (u.includes('/reel')) return 'reels'
  if (u.includes('/shorts/')) return 'short'
  if (u.includes('instagram.com/p/')) return 'post'
  if (u.includes('/stories/')) return 'story'
  if (u.includes('tiktok.com')) return 'video'
  if (u.includes('youtube.com/watch') || u.includes('youtu.be')) return 'video'
  if (u.includes('pinterest') || u.includes('pin.it')) return 'pin'
  if (u.includes('behance.net/gallery')) return 'projeto'
  if (u.includes('facebook.com/ads/library')) return 'anuncio'
  return null
}

export function youtubeId(url = '') {
  const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)
  return m ? m[1] : null
}

export function limparUrl(url = '') {
  try {
    const u = new URL(url.trim())
    ;['igsh', 'utm_source', 'utm_medium', 'utm_campaign', 'si', 'fbclid', 'is_from_webapp', 'sender_device'].forEach((p) => u.searchParams.delete(p))
    return u.toString()
  } catch {
    return url.trim()
  }
}

export function extrairLinks(texto = '') {
  const achados = texto.match(/https?:\/\/[^\s<>"')]+/g) || []
  return [...new Set(achados.map(limparUrl))]
}

export function semAcento(s = '') {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '')
}

export function slugify(s = '') {
  return semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export function listaDeTexto(v) {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean)
  if (!v) return []
  return String(v).split(',').map((x) => x.trim()).filter(Boolean)
}

export function dataBR(d) {
  if (!d) return ''
  const dt = new Date(d.length === 10 ? d + 'T12:00:00' : d)
  return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function hojeISO() {
  return new Date().toISOString().slice(0, 10)
}

export function igUsuario(v = '') {
  if (!v) return ''
  const m = v.match(/instagram\.com\/([^/?#]+)/i)
  return (m ? m[1] : v).replace(/^@/, '').trim()
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '')
}
