import Link from 'next/link'
import { notFound } from 'next/navigation'
import Logo from '@/components/Logo'
import Embed from '@/components/Embed'
import { AprovarVideo } from '@/components/AprovarVideo'
import { carregarRoteiro, lerFala } from '../dados'
import { responderVideo } from '../acoes'
import Status from '@/components/StatusAprovacao'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Lumo · Roteiro para aprovação', robots: { index: false } }

export default async function VideoCliente({ params }) {
  const { token, n } = await params
  const r = await carregarRoteiro(token)
  if (!r) notFound()
  const { c, refs } = r
  const blocos = c.blocos || []
  const i = Number.parseInt(n, 10) - 1
  const b = blocos[i]
  if (!b) notFound()
  const ref = refs[b.referencia_id]
  // Formato novo: fala / tela / audio separados. Formato antigo: "Sem fala. Texto: ..." dentro de fala.
  const antigo = lerFala(b.fala)
  const tela = b.tela?.length ? b.tela : antigo.semFala && antigo.texto ? [antigo.texto] : []
  const fala = b.tela?.length || !antigo.semFala ? (b.fala || '').trim() : ''
  const temFala = !!fala
  const total = blocos.length
  const anterior = i > 0 ? `/r/${token}/${i}` : null
  const proximo = i < total - 1 ? `/r/${token}/${i + 2}` : null

  return (
    <main className="publico">
      <div className="linha entre" style={{ padding: '6px 0 22px' }}>
        <Logo sub="" />
        <Link href={`/r/${token}`} className="chip">← todos os vídeos</Link>
      </div>

      <div className="detalhe">
        <div className="coluna" style={{ gap: 10 }}>
          <div className="sobre" style={{ margin: 0 }}>Referência (inspiração)</div>
          {ref ? (
            <>
              <div className="embed-box"><Embed url={ref.url} plataforma={ref.plataforma} thumb={ref.thumb_url} midia={ref.midia_url} /></div>
              <div className="linha entre">
                <span style={{ color: 'var(--suave)', fontSize: 13 }}>{ref.autor || ref.titulo}</span>
                {ref.url && <a href={ref.url} target="_blank" rel="noreferrer" className="btn peq">Abrir original ↗</a>}
              </div>
              <p className="sub" style={{ fontSize: 13, margin: 0 }}>A referência mostra o formato. O vídeo de vocês segue o roteiro ao lado, com a cara e a realidade da sua marca.</p>
            </>
          ) : (
            <div className="vazio">Este vídeo é uma ideia nossa, sem referência externa.</div>
          )}
        </div>

        <div>
          <div className="chips" style={{ marginBottom: 10 }}>
            <span className="chip acao">Vídeo {i + 1} de {total}</span>
            <span className="chip">{temFala ? '🎙️ com fala' : '🎬 imagem + texto na edição'}</span>
            <Status a={b.aprovacao} />
          </div>
          <h1 style={{ fontSize: 28 }}>{b.titulo}</h1>

          {b.nota_cliente && <div className="aviso" style={{ marginTop: 12 }}><b>Da referência pra você:</b> {b.nota_cliente}</div>}

          {temFala && (
            <div className="secao">
              <h2>🎙️ O que vai ser falado</h2>
              <p className="sub" style={{ margin: '0 0 10px' }}>Falado pra câmera, do jeito que está aqui.</p>
              <blockquote className="rv-fala-bloco">{fala}</blockquote>
            </div>
          )}

          {tela.length > 0 && (
            <div className="secao">
              <h2>📝 O que aparece escrito na tela</h2>
              <p className="sub" style={{ margin: '0 0 10px' }}>Entra na edição, na ordem abaixo. Ninguém fala esses textos.</p>
              <ol className="rv-tela">
                {tela.map((t, k) => <li key={k}><span className="rv-tela-n">{k === 0 ? 'Abre' : k === tela.length - 1 && tela.length > 2 ? 'Fecha' : `${k + 1}º`}</span><span>{t}</span></li>)}
              </ol>
            </div>
          )}

          {b.audio && (
            <div className="secao">
              <h2>🔊 Áudio</h2>
              <p className="rv-fala">{b.audio}</p>
            </div>
          )}

          {b.takes?.length > 0 && (
            <div className="secao">
              <h2>Como vamos gravar</h2>
              <ol className="rv-takes">
                {b.takes.map((t) => (
                  <li key={t.id}>{t.descricao}{t.enquadramento ? <span className="chip" style={{ marginLeft: 8 }}>{t.enquadramento}</span> : null}</li>
                ))}
              </ol>
            </div>
          )}

          {b.legenda && (
            <div className="secao">
              <h2>Legenda do post</h2>
              <p className="rv-fala" style={{ whiteSpace: 'pre-line' }}>{b.legenda}</p>
            </div>
          )}

          <div className="secao">
            <AprovarVideo key={b.id} token={token} blocoId={b.id} inicial={b.aprovacao} proximo={proximo} responder={responderVideo} />
          </div>

          <div className="linha entre mt">
            {anterior ? <Link href={anterior} className="btn">← Vídeo {i}</Link> : <span />}
            {proximo ? <Link href={proximo} className="btn">Vídeo {i + 2} →</Link> : <Link href={`/r/${token}`} className="btn prim">Ver resumo e enviar comentário</Link>}
          </div>
        </div>
      </div>
    </main>
  )
}
