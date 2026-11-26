import Link from 'next/link'
import { VIABILIDADES } from '@/lib/util'

export default function RefCard({ r, href, extra }) {
  const nota = r._match?.nota
  return (
    <Link href={href || `/refs/${r.id}`} className="ref">
      <div className="capa">
        {r.thumb_url ? <img src={r.thumb_url} alt="" loading="lazy" /> : <div className="sem">{r.tipo || r.plataforma || 'ref'}<br />sem capa</div>}
        <span className="plat">{r.plataforma}{r.tipo ? ' · ' + r.tipo : ''}</span>
        {nota != null && <span className="nota-match">{nota}/10</span>}
        {r.favorita && <span className="fav">★</span>}
      </div>
      <div className="corpo">
        <div className="titulo">{r.titulo || r.url}</div>
        {r.gancho && <div className="gancho">“{r.gancho}”</div>}
        {r._match?.motivo && <div style={{ fontSize: 12, color: 'var(--suave)' }}>{r._match.motivo}</div>}
        <div className="chips">
          {r.status === 'caixa' && <span className="chip acao">na caixa</span>}
          {r.viabilidade && <span className={'chip ' + r.viabilidade}>{VIABILIDADES[r.viabilidade]?.split(' · ')[0]}</span>}
          {r.formato && <span className="chip">{r.formato}</span>}
          {(r.tags || []).slice(0, 3).map((t) => <span key={t} className="chip">#{t}</span>)}
        </div>
        {extra}
      </div>
    </Link>
  )
}
