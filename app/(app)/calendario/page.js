import Link from 'next/link'
import { supabaseServer } from '@/lib/supabase/server'
import { listarCalendario, listarClientes, progressoMes } from '@/lib/dados'
import { novoItemCalendario, mudarItemCalendario, apagarItemCalendario } from '../acoes'
import ItemCalendario from '@/components/ItemCalendario'
import { Copiar } from '@/components/Cliente'

const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const META_ROT = { videos: 'vídeos', posts: 'posts', carrosseis: 'carrosséis', stories: 'stories' }

function iso(d) { return d.toISOString().slice(0, 10) }

export default async function Calendario({ searchParams }) {
  const sp = await searchParams
  const hoje = new Date()
  const [ano, mes] = (sp.mes || iso(hoje).slice(0, 7)).split('-').map(Number)
  const ini = new Date(Date.UTC(ano, mes - 1, 1))
  const fim = new Date(Date.UTC(ano, mes, 0))
  const gIni = new Date(ini); gIni.setUTCDate(1 - ((ini.getUTCDay() + 6) % 7)) // começa na segunda
  const gFim = new Date(fim); gFim.setUTCDate(fim.getUTCDate() + (6 - ((fim.getUTCDay() + 6) % 7)))
  const db = await supabaseServer()
  const [itens, clientes, progresso] = await Promise.all([
    listarCalendario(db, { de: iso(gIni), ate: iso(gFim), cliente_id: sp.cliente }),
    listarClientes(db),
    progressoMes(db, `${ano}-${String(mes).padStart(2, '0')}`),
  ])
  const dias = []
  for (let d = new Date(gIni); d <= gFim; d.setUTCDate(d.getUTCDate() + 1)) dias.push(iso(d))
  const ant = new Date(Date.UTC(ano, mes - 2, 1)), prox = new Date(Date.UTC(ano, mes, 1))
  const qs = (m) => `?mes=${iso(m).slice(0, 7)}${sp.cliente ? '&cliente=' + sp.cliente : ''}`
  const rotMes = `${NOMES_MES[mes - 1]} de ${ano}`
  const comando = `Monta o calendário de ${rotMes} no Lumo Estúdio pra todos os clientes ativos: bate a meta do contrato de cada um, usa as refs que combinam e as trends do radar, e distribui nas semanas.`
  const prog = progresso.filter((p) => !sp.cliente || p.id === sp.cliente)
  return (
    <>
      <div className="topo-pagina">
        <div>
          <div className="sobre">Calendário</div>
          <h1 style={{ textTransform: 'capitalize' }}>{rotMes}</h1>
          <p className="sub">O que vai pro ar, de quem e em que pé está. Clique num item pra mudar o status ou a data.</p>
        </div>
        <div className="linha">
          <Link className="btn" href={qs(ant)}>←</Link>
          <Link className="btn" href={`?mes=${iso(hoje).slice(0, 7)}`}>Hoje</Link>
          <Link className="btn" href={qs(prox)}>→</Link>
          <form className="linha">
            <input type="hidden" name="mes" value={`${ano}-${String(mes).padStart(2, '0')}`} />
            <select className="sel" name="cliente" defaultValue={sp.cliente || ''} style={{ width: 180 }}>
              <option value="">Todos os clientes</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
            <button className="btn">Filtrar</button>
          </form>
        </div>
      </div>

      <div className="grade" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', marginBottom: 18 }}>
        {prog.map((p) => {
          const metas = Object.entries(p.metas || {}).filter(([, v]) => Number(v) > 0)
          return (
            <div key={p.id} className="cartao" style={{ padding: 14, borderLeft: `4px solid ${p.cor || 'var(--acao)'}` }}>
              <b style={{ fontSize: 13 }}>{p.nome}</b>
              {metas.length ? metas.map(([k, v]) => {
                const ar = p.feito[k] || 0
                const n = Math.max(p.planejado[k] || 0, ar)
                return (
                  <div key={k} style={{ marginTop: 8 }}>
                    <div className="linha entre" style={{ fontSize: 12 }}><span>{META_ROT[k] || k}{ar ? <span className="sub"> · {ar} no ar</span> : null}</span><span style={{ color: n >= v ? 'var(--verde)' : 'var(--amarelo)' }}>{n}/{v}</span></div>
                    <div className="barra" style={{ height: 5 }}><div style={{ width: Math.min(100, (n / v) * 100) + '%', background: n >= v ? 'var(--verde)' : 'var(--acao)' }} /></div>
                  </div>
                )
              }) : <p className="sub" style={{ fontSize: 12, margin: '6px 0 0' }}>{p.total} no mês · sem meta cadastrada (<Link className="laranja" href={`/clientes/${p.id}/editar`}>definir</Link>)</p>}
            </div>
          )
        })}
      </div>

      <form action={novoItemCalendario} className="cartao linha" style={{ marginBottom: 14 }}>
        <input type="date" className="input" name="data" required defaultValue={iso(hoje).slice(0, 7) === `${ano}-${String(mes).padStart(2, '0')}` ? iso(hoje) : iso(ini)} style={{ width: 160 }} />
        <select className="sel" name="cliente_id" required defaultValue={sp.cliente || ''} style={{ width: 180 }}>
          <option value="" disabled>Cliente</option>
          {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <select className="sel" name="formato" defaultValue="reels" style={{ width: 140 }}>
          {['reels', 'carrossel', 'post', 'story', 'video'].map((f) => <option key={f}>{f}</option>)}
        </select>
        <input className="input" name="titulo" required placeholder="Pauta" style={{ flex: 1, minWidth: 200 }} />
        <button className="btn prim">Adicionar</button>
      </form>
      <div className="comando" style={{ marginBottom: 18 }}>
        <span><b className="laranja">Pro Claude:</b> {comando}</span>
        <Copiar texto={comando} rotulo="Copiar comando" />
      </div>

      <div className="cal">
        {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <div key={d} className="cal-cab">{d}</div>)}
        {dias.map((d) => {
          const doDia = itens.filter((i) => i.data === d)
          const fora = d.slice(0, 7) !== `${ano}-${String(mes).padStart(2, '0')}`
          return (
            <div key={d} className={'cal-dia' + (fora ? ' fora' : '') + (d === iso(hoje) ? ' hoje' : '')}>
              <span className="cal-num">{Number(d.slice(8))}</span>
              {doDia.map((it) => <ItemCalendario key={it.id} it={it} mudar={mudarItemCalendario} apagar={apagarItemCalendario} />)}
            </div>
          )
        })}
      </div>
    </>
  )
}
