import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { obterCarrossel } from '@/lib/dados'
import EditorCarrossel from '@/components/EditorCarrossel'
import { salvarCarrosselAcao, apagarCarrossel } from '../../acoes'
import { Acao } from '@/components/Cliente'

export default async function Carrossel({ params }) {
  const { id } = await params
  const db = await supabaseServer()
  const c = await obterCarrossel(db, id)
  if (!c) notFound()
  const { data: clientes } = await db.from('clientes').select('id,nome,cor,instagram,manual').eq('ativo', true).order('nome')
  const { cliente, ...carrossel } = c
  return (
    <>
      <div className="linha entre" style={{ marginBottom: 14 }}>
        <Link href="/carrossel" className="chip">← carrosséis</Link>
        <Acao acao={apagarCarrossel} args={[c.id]} rotulo="Apagar" confirmar="Apagar este carrossel?" className="btn peq fantasma perigo" />
      </div>
      <EditorCarrossel inicial={carrossel} clientes={clientes || []} salvar={salvarCarrosselAcao} />
    </>
  )
}
