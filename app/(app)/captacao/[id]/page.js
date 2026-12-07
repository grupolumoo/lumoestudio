import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import { obterCaptacao } from '@/lib/dados'
import ModoSet from '@/components/ModoSet'
import { salvarCaptacao, apagarCaptacao } from '../../acoes'
import { Acao, Copiar } from '@/components/Cliente'
import { linkCaptacaoCliente } from '@/lib/link'
import Status from '@/components/StatusAprovacao'

export default async function Captacao({ params }) {
  const { id } = await params
  const db = await supabaseServer()
  const c = await obterCaptacao(db, id)
  if (!c) notFound()
  const refIds = (c.blocos || []).map((b) => b.referencia_id).filter(Boolean)
  const refs = refIds.length ? (await db.from('referencias').select('id,titulo,url,thumb_url').in('id', refIds)).data || [] : []
  const link = linkCaptacaoCliente(c.id)
  const blocos = c.blocos || []
  const respondidos = blocos.filter((b) => b.aprovacao && b.aprovacao.decisao !== 'pendente')
  return (
    <>
      <div className="linha entre">
        <Link href="/captacao" className="chip">← captações</Link>
        <div className="linha">
          <Copiar texto={link} rotulo="Copiar link de aprovação" className="btn peq prim" />
          <a href={link} target="_blank" rel="noreferrer" className="btn peq">Ver como o cliente ↗</a>
          <Link href={`/captacao/${c.id}/roteiro`} className="btn peq">Roteiro pra imprimir</Link>
          <Copiar texto={`Gera o roteiro oficial da Lumo (.docx) da captação "${c.titulo}" do Lumo Estúdio (id ${c.id}) pra mandar pro cliente aprovar.`} rotulo="Comando: roteiro .docx" />
          <Acao acao={apagarCaptacao} args={[c.id]} rotulo="Apagar" confirmar="Apagar essa captação?" className="btn peq fantasma perigo" />
        </div>
      </div>
      {respondidos.length > 0 && (
        <div className="cartao mt coluna" style={{ maxWidth: 820 }}>
          <b>Resposta do cliente: {respondidos.length} de {blocos.length} vídeos</b>
          {blocos.map((b, i) => b.aprovacao && b.aprovacao.decisao !== 'pendente' ? (
            <div key={b.id} className="linha" style={{ alignItems: 'flex-start' }}>
              <Status a={b.aprovacao} />
              <span><b>{String(i + 1).padStart(2, '0')} · {b.titulo}</b>{b.aprovacao.comentario ? <> · <i>{b.aprovacao.comentario}</i></> : null}</span>
            </div>
          ) : null)}
        </div>
      )}
      <ModoSet inicial={c} refs={refs} salvar={salvarCaptacao} />
    </>
  )
}
