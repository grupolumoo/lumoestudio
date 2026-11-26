'use client'
import { useEffect, useRef } from 'react'
import { youtubeId } from '@/lib/util'

function carregar(src, id) {
  return new Promise((ok) => {
    if (document.getElementById(id)) return ok()
    const s = document.createElement('script')
    s.id = id; s.src = src; s.async = true; s.onload = ok; s.onerror = ok
    document.body.appendChild(s)
  })
}

// Mostra o post original ao vivo (Instagram, TikTok, YouTube, Pinterest, Facebook).
export default function Embed({ url, plataforma, thumb, midia }) {
  const caixa = useRef(null)

  useEffect(() => {
    if (!url) return
    if (plataforma === 'instagram' || plataforma === 'threads') {
      carregar('https://www.instagram.com/embed.js', 'ig-embed').then(() => window.instgrm?.Embeds?.process())
    } else if (plataforma === 'tiktok') {
      const s = document.getElementById('tt-embed'); if (s) s.remove()
      carregar('https://www.tiktok.com/embed.js', 'tt-embed')
    } else if (plataforma === 'pinterest') {
      carregar('https://assets.pinterest.com/js/pinit.js', 'pin-embed').then(() => window.PinUtils?.build?.())
    }
  }, [url, plataforma])

  if (midia && /\.(mp4|mov|webm)(\?|$)/i.test(midia)) {
    return <video src={midia} controls playsInline style={{ width: '100%', display: 'block' }} />
  }
  if (!url) return thumb ? <img src={thumb} alt="" style={{ width: '100%', display: 'block' }} /> : null

  if (plataforma === 'youtube') {
    const id = youtubeId(url)
    const short = url.includes('/shorts/')
    if (id) return <iframe src={`https://www.youtube.com/embed/${id}`} style={{ aspectRatio: short ? '9/16' : '16/9', width: '100%' }} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
  }
  if (plataforma === 'instagram') {
    return (
      <div ref={caixa} style={{ padding: 8 }}>
        <blockquote className="instagram-media" data-instgrm-permalink={url} data-instgrm-version="14" style={{ width: '100%', margin: 0, minWidth: 0, background: '#fff', borderRadius: 10 }}>
          <a href={url} target="_blank" rel="noreferrer">Abrir no Instagram</a>
        </blockquote>
      </div>
    )
  }
  if (plataforma === 'threads') {
    return (
      <div style={{ padding: 8 }}>
        <blockquote className="text-post-media" data-text-post-permalink={url} data-text-post-version="0" style={{ margin: 0 }}>
          <a href={url} target="_blank" rel="noreferrer">Abrir no Threads</a>
        </blockquote>
      </div>
    )
  }
  if (plataforma === 'tiktok') {
    const id = url.match(/video\/(\d+)/)?.[1]
    return (
      <div style={{ padding: 8 }}>
        <blockquote className="tiktok-embed" cite={url} data-video-id={id} style={{ margin: 0, maxWidth: '100%', minWidth: 0 }}>
          <section><a href={url} target="_blank" rel="noreferrer">Abrir no TikTok</a></section>
        </blockquote>
      </div>
    )
  }
  if (plataforma === 'pinterest') {
    return (
      <div style={{ padding: 12, display: 'flex', justifyContent: 'center' }}>
        <a data-pin-do="embedPin" data-pin-width="large" href={url}>Abrir no Pinterest</a>
      </div>
    )
  }
  if (plataforma === 'facebook') {
    return <iframe src={`https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(url)}&show_text=true&width=420`} style={{ width: '100%', minHeight: 560 }} allow="encrypted-media; picture-in-picture" />
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" style={{ display: 'block' }}>
      {thumb ? <img src={thumb} alt="" style={{ width: '100%', display: 'block' }} /> : <div className="vazio" style={{ margin: 12 }}>Abrir referência ↗</div>}
    </a>
  )
}
