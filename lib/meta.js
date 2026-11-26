// Busca título e miniatura de um link (o melhor que der, sem travar).
import { detectarPlataforma, youtubeId } from './util'

function pegar(html, prop) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i')
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i')
  const m = html.match(re) || html.match(re2)
  return m ? decodificar(m[1]) : null
}

function decodificar(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
}

async function comTempo(url, opts = {}, ms = 6000) {
  const c = new AbortController()
  const t = setTimeout(() => c.abort(), ms)
  try {
    return await fetch(url, { ...opts, signal: c.signal, redirect: 'follow' })
  } finally {
    clearTimeout(t)
  }
}

export async function buscarMeta(url) {
  const plataforma = detectarPlataforma(url)
  const out = { titulo: null, autor: null, thumb_url: null }
  try {
    if (plataforma === 'youtube') {
      const id = youtubeId(url)
      if (id) out.thumb_url = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
      const r = await comTempo(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`)
      if (r.ok) { const j = await r.json(); out.titulo = j.title; out.autor = j.author_name }
      return out
    }
    if (plataforma === 'tiktok') {
      const r = await comTempo(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`)
      if (r.ok) { const j = await r.json(); out.titulo = j.title; out.autor = j.author_name; out.thumb_url = j.thumbnail_url }
      return out
    }
    const r = await comTempo(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; LumoEstudio/1.0; +https://lumo)', 'accept-language': 'pt-BR,pt;q=0.9' },
    })
    if (!r.ok) return out
    const html = (await r.text()).slice(0, 300000)
    out.titulo = pegar(html, 'og:title') || pegar(html, 'twitter:title') || (html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ? decodificar(html.match(/<title[^>]*>([^<]+)<\/title>/i)[1]) : null)
    out.thumb_url = pegar(html, 'og:image') || pegar(html, 'twitter:image')
    out.autor = pegar(html, 'og:site_name')
  } catch {}
  if (out.titulo) out.titulo = out.titulo.trim().slice(0, 300)
  return out
}
