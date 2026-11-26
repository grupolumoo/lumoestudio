import Link from 'next/link'
import { supabaseServer } from '@/lib/supabase/server'
import { salvarLinks } from '@/lib/dados'
import { extrairLinks } from '@/lib/util'
import { anotarCompartilhado } from '../acoes'
import RefCard from '@/components/RefCard'

export const dynamic = 'force-dynamic'

// Recebe o "Compartilhar → Lumo Estúdio" do celular (Android) ou do Atalho (iPhone).
export default async function Compartilhar({ searchParams }) {
  const sp = await searchParams
  const bruto = [sp.url, sp.text, sp.title].filter(Boolean).join(' ')
  const links = extrairLinks(bruto)
  const db = await supabaseServer()
  const { data: { user } } = await db.auth.getUser()
  let res = { criadas: [], repetidas: [] }
  if (links.length) res = await salvarLinks(db, { links, salvo_por: user.email.split('@')[0] })
  const ids = [...res.criadas, ...res.repetidas].map((r) => r.id)
  const { data: refs } = ids.length ? await db.from('referencias').select('*').in('id', ids) : { data: [] }
  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      {links.length ? (
        <>
          <div className="sobre">Caixa de entrada</div>
          <h1>{res.criadas.length ? 'Salvo! ✓' : 'Já estava salvo'}</h1>
          <p className="sub">{res.criadas.length ? 'A referência entrou na caixa. O Claude analisa depois.' : 'Esse link já estava no banco, nada duplicado.'}</p>
          <div className="coluna mt">
            {(refs || []).map((r) => <RefCard key={r.id} r={r} />)}
          </div>
          {res.criadas.length > 0 && (
            <form action={anotarCompartilhado} className="cartao coluna mt">
              {res.criadas.map((r) => <input key={r.id} type="hidden" name="ids" value={r.id} />)}
              <label className="campo">Por que salvou? (opcional)<input className="input" name="nota" placeholder="Ex.: gancho bom pra Vitale" autoFocus /></label>
              <button className="btn prim">Salvar nota</button>
            </form>
          )}
          <div className="linha mt"><Link href="/caixa" className="btn">Ver a caixa</Link><Link href="/" className="btn fantasma">Painel</Link></div>
        </>
      ) : (
        <>
          <h1>Nenhum link encontrado</h1>
          <p className="sub">O que chegou foi: “{bruto || 'nada'}”. Tente compartilhar de novo, ou cole o link na caixa.</p>
          <Link href="/caixa" className="btn prim mt">Abrir a caixa</Link>
        </>
      )}
    </div>
  )
}
