import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { obterCaptacao } from '@/lib/dados'
import { dataBR } from '@/lib/util'
import Imprimir from '@/components/Imprimir'

export default async function Roteiro({ params }) {
  const { id } = await params
  const db = await supabaseServer()
  const c = await obterCaptacao(db, id)
  if (!c) notFound()
  const blocos = c.blocos || []
  const direcao = (b) => [b.obs, ...(b.takes || []).map((t, i) => `${i + 1}. ${t.descricao}${t.enquadramento ? ` (${t.enquadramento})` : ''}`)].filter(Boolean)
  return (
    <>
      <div className="linha entre nao-imprimir" style={{ marginBottom: 16 }}>
        <Link href={`/captacao/${c.id}`} className="chip">← captação</Link>
        <Imprimir />
      </div>
      <article className="roteiro-doc">
        <header className="linha entre">
          <img src="https://propostaslumo.netlify.app/lumo-logo.png" alt="Lumo" style={{ height: 34, filter: 'invert(1)' }} />
          <span className="rt-tag">Roteiro para aprovação</span>
        </header>
        <table className="rt-tab">
          <tbody>
            <tr><th>Cliente</th><td>{c.cliente?.nome || '—'}</td><th>Data</th><td>{dataBR(c.data) || dataBR(new Date().toISOString())}</td></tr>
            <tr><th>Plataforma</th><td>Reels / TikTok / Stories</td><th>Responsável</th><td>Grupo Lumo</td></tr>
          </tbody>
        </table>
        {c.objetivo && <p className="rt-obj"><b>Objetivo dos vídeos:</b> {c.objetivo}</p>}
        <table className="rt-tab rt-indice">
          <thead><tr><th style={{ width: 70 }}>Vídeo</th><th>Roteiro / Fala</th><th>Direção de cena</th></tr></thead>
          <tbody>
            {blocos.map((b, i) => (
              <tr key={b.id}><td><b>{String(i + 1).padStart(2, '0')}</b></td><td>{b.titulo}</td><td>{direcao(b)[0] || '—'}</td></tr>
            ))}
          </tbody>
        </table>
        {blocos.map((b, i) => (
          <section key={b.id} className="rt-video">
            <h2>Vídeo {String(i + 1).padStart(2, '0')} · {b.titulo}</h2>
            {b.fala && <><h3>Roteiro falado</h3><p>{b.fala}</p></>}
            {b.tela?.length > 0 && <><h3>Texto na tela</h3><ol>{b.tela.map((t, k) => <li key={k}>{t}</li>)}</ol></>}
            {b.audio && <><h3>Áudio</h3><p>{b.audio}</p></>}
            {direcao(b).length > 0 && <><h3>Orientação de gravação</h3><ul>{direcao(b).map((d, k) => <li key={k}>{d}</li>)}</ul></>}
            {b.legenda && <><h3>Legenda com CTA</h3><p>{b.legenda}</p></>}
            <h3>Observações do cliente</h3>
            <div className="rt-linhas" />
          </section>
        ))}
        {!blocos.length && <p>Esta captação ainda não tem cenas.</p>}
      </article>
    </>
  )
}
