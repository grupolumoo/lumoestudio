import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { obterRef } from '@/lib/dados'
import { salvarRefForm } from '../../../acoes'
import { PLATAFORMAS, TIPOS, VIABILIDADES } from '@/lib/util'

export default async function Editar({ params }) {
  const { id } = await params
  const db = await supabaseServer()
  const r = await obterRef(db, id)
  if (!r) notFound()
  const C = ({ n, l, area, ph }) => (
    <label className="campo">{l}{area
      ? <textarea className="area" name={n} defaultValue={r[n] || ''} placeholder={ph} />
      : <input className="input" name={n} defaultValue={Array.isArray(r[n]) ? r[n].join(', ') : r[n] || ''} placeholder={ph} />}</label>
  )
  return (
    <>
      <Link href={`/refs/${r.id}`} className="chip">← voltar</Link>
      <h1 style={{ margin: '16px 0 22px' }}>Editar referência</h1>
      <form action={salvarRefForm} className="cartao coluna" style={{ gap: 14, maxWidth: 900 }}>
        <input type="hidden" name="id" value={r.id} />
        <C n="titulo" l="Título" />
        <div className="grade g3">
          <label className="campo">Plataforma<select className="sel" name="plataforma" defaultValue={r.plataforma || ''}>{PLATAFORMAS.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="campo">Formato<select className="sel" name="tipo" defaultValue={r.tipo || ''}><option value="">—</option>{TIPOS.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="campo">Viabilidade<select className="sel" name="viabilidade" defaultValue={r.viabilidade || ''}><option value="">—</option>{Object.entries(VIABILIDADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
        <C n="nota" l="Por que salvou" />
        <C n="gancho" l="Gancho" />
        <C n="resumo" l="Resumo" area />
        <C n="por_que_funciona" l="Por que funciona" area />
        <div className="grade g3">
          <C n="formato" l="Estrutura" ph="POV, talking head, antes e depois…" />
          <C n="estilo_camera" l="Câmera" />
          <C n="trilha" l="Trilha" />
        </div>
        <C n="viabilidade_motivo" l="O que precisa pra gravar" />
        <div className="grade g2">
          <C n="tags" l="Tags (vírgula)" />
          <C n="nichos" l="Nichos (vírgula)" />
        </div>
        <div className="grade g2">
          <C n="thumb_url" l="Link da capa" />
          <C n="midia_url" l="Link do vídeo" />
        </div>
        <label className="linha"><input type="checkbox" name="marcar_processada" defaultChecked={r.status === 'caixa'} /> Marcar como pronta (sai da caixa)</label>
        <div className="linha"><button className="btn prim">Salvar</button><Link href={`/refs/${r.id}`} className="btn fantasma">Cancelar</Link></div>
      </form>
    </>
  )
}
