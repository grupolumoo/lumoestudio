import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { obterCliente } from '@/lib/dados'
import ClienteForm from '@/components/ClienteForm'

export default async function Editar({ params }) {
  const { id } = await params
  const c = await obterCliente(await supabaseServer(), id)
  if (!c) notFound()
  return (<><div className="sobre">{c.nome}</div><h1 style={{ marginBottom: 22 }}>Editar ficha</h1><ClienteForm c={c} /></>)
}
