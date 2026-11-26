import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { obterCaptacao } from '@/lib/dados'
import ModoSet from '@/components/ModoSet'
import { salvarCaptacao, apagarCaptacao } from '../../acoes'
import { Acao } from '@/components/Cliente'

export default async function Captacao({ params }) {
  const { id } = await params
  const db = await supabaseServer()
  const c = await obterCaptacao(db, id)
  if (!c) notFound()
  const refIds = (c.blocos || []).map((b) => b.referencia_id).filter(Boolean)
  const refs = refIds.length ? (await db.from('referencias').select('id,titulo,url,thumb_url').in('id', refIds)).data || [] : []
  return (
    <>
      <div className="linha entre">
        <Link href="/captacao" className="chip">← captações</Link>
        <Acao acao={apagarCaptacao} args={[c.id]} rotulo="Apagar" confirmar="Apagar essa captação?" className="btn peq fantasma perigo" />
      </div>
      <ModoSet inicial={c} refs={refs} salvar={salvarCaptacao} />
    </>
  )
}
