import { supabaseServer } from '@/lib/supabase/server'
import { listarTrends } from '@/lib/dados'
import { salvarTrendForm, apagarTrend } from '../acoes'
import { Acao, Copiar } from '@/components/Cliente'
import { PLATAFORMAS, TIPOS_TREND, dataBR } from '@/lib/util'

const COMANDO = 'Roda o radar de trends do Lumo Estúdio: pesquisa áudios, formatos e temas em alta no Instagram, TikTok e YouTube pros nichos dos nossos clientes, e salva cada trend com como usar e validade.'

export default async function Radar({ searchParams }) {
  const sp = await searchParams
  const db = await supabaseServer()
  const vencidas = sp.vencidas === '1'
  const trends = await listarTrends(db, { ativas: !vencidas })
  return (
    <>
      <div className="topo-pagina">
        <div>
          <div className="sobre">Radar de trends</div>
          <h1>O que está <span className="laranja">quente</span> agora</h1>
          <p className="sub">Toda trend tem prazo de validade. Quando vence, sai do radar.</p>
        </div>
        <a className="btn fantasma" href={vencidas ? '/radar' : '/radar?vencidas=1'}>{vencidas ? 'Ver ativas' : 'Ver vencidas'}</a>
      </div>
      <div className="comando" style={{ marginBottom: 20 }}>
        <span><b className="laranja">Pro Claude:</b> {COMANDO}</span>
        <Copiar texto={COMANDO} rotulo="Copiar comando" />
      </div>
      <div className="grade" style={{ gridTemplateColumns: '2fr 1fr', alignItems: 'start' }}>
        <div className="coluna">
          {trends.map((t) => (
            <div key={t.id} className="cartao">
              <div className="linha entre">
                <div className="chips">
                  <span className="chip acao">{t.tipo}</span>
                  {t.plataforma && <span className="chip">{t.plataforma}</span>}
                  {(t.nichos || []).map((n) => <span key={n} className="chip">{n}</span>)}
                </div>
                <span className="laranja" title="força">{'●'.repeat(t.forca || 1)}<span style={{ color: 'var(--linha-2)' }}>{'●'.repeat(5 - (t.forca || 1))}</span></span>
              </div>
              <h2 style={{ margin: '12px 0 6px' }}>{t.titulo}</h2>
              {t.descricao && <p style={{ margin: '0 0 8px', color: 'var(--suave)' }}>{t.descricao}</p>}
              {t.como_usar && <div className="aviso"><b>Como usar:</b> {t.como_usar}</div>}
              <div className="linha entre mt">
                <small style={{ color: 'var(--fraco)' }}>{t.valida_ate ? 'Válida até ' + dataBR(t.valida_ate) : 'Sem validade'} · fonte: {t.fonte || '—'}</small>
                <div className="linha">
                  {t.url && <a className="btn peq" href={t.url} target="_blank" rel="noreferrer">Ver ↗</a>}
                  <Acao acao={apagarTrend} args={[t.id]} rotulo="✕" className="btn peq fantasma perigo" />
                </div>
              </div>
            </div>
          ))}
          {!trends.length && <div className="vazio">{vencidas ? 'Nenhuma trend vencida.' : 'Radar vazio. Copie o comando acima e mande pro Claude.'}</div>}
        </div>
        <form action={salvarTrendForm} className="cartao coluna" style={{ position: 'sticky', top: 20 }}>
          <h2>Adicionar trend</h2>
          <input className="input" name="titulo" placeholder="Nome da trend" required />
          <textarea className="area" name="descricao" placeholder="O que é" style={{ minHeight: 60 }} />
          <textarea className="area" name="como_usar" placeholder="Como a gente usaria" style={{ minHeight: 60 }} />
          <div className="grade g2">
            <select className="sel" name="tipo" defaultValue="formato">{TIPOS_TREND.map((t) => <option key={t}>{t}</option>)}</select>
            <select className="sel" name="plataforma" defaultValue="instagram">{PLATAFORMAS.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          <input className="input" name="url" placeholder="Link de exemplo" />
          <input className="input" name="nichos" placeholder="Nichos (vírgula)" />
          <div className="grade g2">
            <label className="campo">Força (1-5)<input className="input" type="number" min="1" max="5" name="forca" defaultValue="3" /></label>
            <label className="campo">Válida até<input className="input" type="date" name="valida_ate" /></label>
          </div>
          <button className="btn prim">Salvar no radar</button>
        </form>
      </div>
    </>
  )
}
