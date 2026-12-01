import Link from 'next/link'
import { supabaseServer } from '@/lib/supabase/server'
import { contar, buscarRefs, listarTrends, listarBoards } from '@/lib/dados'
import RefCard from '@/components/RefCard'
import { dataBR } from '@/lib/util'

export default async function Painel() {
  const db = await supabaseServer()
  const [n, { refs }, trends, boards] = await Promise.all([
    contar(db),
    buscarRefs(db, { status: 'processada', limite: 8 }),
    listarTrends(db, { ativas: true }),
    listarBoards(db),
  ])
  const aguardando = boards.filter((b) => b.status === 'enviado' || b.status === 'respondido').slice(0, 5)
  return (
    <>
      <div className="topo-pagina">
        <div>
                    <h1>O que a gente vai <span className="laranja">criar</span> hoje?</h1>
          <p className="sub">Salve tudo que for bom, deixe o Claude organizar e chegue no cliente com a gravação pronta.</p>
        </div>
        <Link href="/caixa" className="btn prim">+ Salvar referência</Link>
      </div>

      <div className="grade g4 stats">
        <Link href="/caixa" className="cartao stat c-laranja"><div className="numero">{n.caixa}</div><div className="rotulo">Na caixa de entrada</div></Link>
        <Link href="/refs" className="cartao stat c-azul"><div className="numero">{n.refs}</div><div className="rotulo">Refs prontas pra usar</div></Link>
        <Link href="/clientes" className="cartao stat c-verde"><div className="numero">{n.clientes}</div><div className="rotulo">Clientes ativos</div></Link>
        <Link href="/radar" className="cartao stat c-amarelo"><div className="numero">{n.trends_ativas}</div><div className="rotulo">Trends no radar</div></Link>
      </div>

      {n.caixa > 0 && (
        <div className="aviso mt linha entre">
          <span>Tem <b>{n.caixa}</b> referência(s) esperando o Claude analisar.</span>
          <Link href="/caixa" className="btn peq">Ver o comando</Link>
        </div>
      )}

      <div className="espaco" />
      <div className="grade" style={{ gridTemplateColumns: '2fr 1fr' }}>
        <div>
          <div className="linha entre"><h2>Últimas refs processadas</h2><Link href="/refs" className="chip">ver todas →</Link></div>
          {refs.length ? <div className="mural" style={{ columns: '3 220px' }}>{refs.map((r) => <RefCard key={r.id} r={r} />)}</div> : <div className="vazio">Nenhuma ref processada ainda.</div>}
        </div>
        <div className="coluna" style={{ gap: 16 }}>
          <div className="cartao">
            <div className="linha entre"><h2 style={{ margin: 0 }}>Radar</h2><Link href="/radar" className="chip">abrir →</Link></div>
            {trends.slice(0, 6).map((t) => (
              <div key={t.id} className="secao" style={{ marginTop: 12, paddingTop: 12 }}>
                <div className="linha entre" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><b>{t.titulo}</b><span className="forca" title={`força ${t.forca || 1} de 5`}>{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= (t.forca || 1) ? 'on' : ''} />)}</span></div>
                <div style={{ color: 'var(--suave)', fontSize: 12 }}>{t.tipo} · {t.plataforma}{t.valida_ate ? ' · até ' + dataBR(t.valida_ate) : ''}</div>
              </div>
            ))}
            {!trends.length && <p className="sub">Sem trends ativas. Peça pro Claude rodar o radar.</p>}
          </div>
          <div className="cartao">
            <h2>Boards com o cliente</h2>
            {aguardando.map((b) => (
              <Link key={b.id} href={`/boards/${b.id}`} className="linha entre secao" style={{ marginTop: 10, paddingTop: 10 }}>
                <span><b>{b.titulo}</b><br /><small style={{ color: 'var(--suave)' }}>{b.cliente?.nome || 'sem cliente'}</small></span>
                <span className={'chip ' + (b.status === 'respondido' ? 'facil' : 'media')}>{b.status === 'respondido' ? 'respondeu' : 'aguardando'}</span>
              </Link>
            ))}
            {!aguardando.length && <p className="sub">Nenhum board enviado.</p>}
          </div>
        </div>
      </div>
    </>
  )
}
