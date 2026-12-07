import Link from 'next/link'
import { notFound } from 'next/navigation'
import Logo from '@/components/Logo'
import Status from '@/components/StatusAprovacao'
import { ComentarioGeral } from '@/components/AprovarVideo'
import { dataBR } from '@/lib/util'
import { carregarRoteiro, lerFala } from './dados'
import { responderGeral } from './acoes'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Lumo · Roteiro para aprovação', robots: { index: false } }

export default async function RoteiroCliente({ params }) {
  const { token } = await params
  const r = await carregarRoteiro(token)
  if (!r) notFound()
  const { c, refs } = r
  const blocos = c.blocos || []
  const respondidos = blocos.filter((b) => b.aprovacao && b.aprovacao.decisao !== 'pendente').length
  const comFala = blocos.filter((b) => b.fala && !lerFala(b.fala).semFala).length

  return (
    <main className="publico">
      <div className="marca" style={{ padding: '10px 0 34px' }}><Logo grande sub="" /></div>
      <div className="sobre">{c.cliente?.nome ? `Para ${c.cliente.nome}` : 'Roteiro'}{c.data ? ` · gravação ${dataBR(c.data)}` : ''}</div>
      <h1 style={{ fontSize: 36 }}>Roteiro dos vídeos para aprovação</h1>
      <p className="sub" style={{ fontSize: 16 }}>
        São {blocos.length} vídeos{comFala ? `, ${comFala} com fala e ${blocos.length - comFala} só com imagem e texto na edição` : ''}.
        Em cada um você vê a <b>referência</b> que usamos como inspiração, <b>o que vai ser falado ou escrito</b> e <b>como vamos gravar</b>. Aprove ou peça ajuste vídeo por vídeo.
      </p>
      {c.objetivo && <div className="aviso mt"><b>A ideia deste ciclo:</b> {c.objetivo}</div>}

      <div className="linha entre mt">
        <b>{respondidos} de {blocos.length} respondidos</b>
        {blocos.length > 0 && <Link href={`/r/${token}/1`} className="btn prim">Começar pelo vídeo 1 →</Link>}
      </div>

      <div className="rv-lista mt">
        {blocos.map((b, i) => {
          const ref = refs[b.referencia_id]
          const { semFala } = lerFala(b.fala)
          return (
            <Link key={b.id} href={`/r/${token}/${i + 1}`} className="rv-card">
              <div className="rv-thumb">{ref?.thumb_url && !/cdninstagram|fbcdn|tiktokcdn/.test(ref.thumb_url) ? <img src={ref.thumb_url} alt="" /> : <span>{String(i + 1).padStart(2, '0')}</span>}</div>
              <div className="coluna" style={{ gap: 6, minWidth: 0 }}>
                <div className="sobre" style={{ margin: 0 }}>Vídeo {String(i + 1).padStart(2, '0')} · {b.fala ? (semFala ? 'imagem + texto' : 'com fala') : 'imagem + texto'}</div>
                <b className="rv-titulo">{b.titulo}</b>
                <Status a={b.aprovacao} />
              </div>
            </Link>
          )
        })}
      </div>

      <div className="mt"><ComentarioGeral token={token} responder={responderGeral} /></div>
    </main>
  )
}
