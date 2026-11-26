import Link from 'next/link'
import { salvarClienteForm } from '@/app/(app)/acoes'

export default function ClienteForm({ c = {} }) {
  const m = c.manual || {}
  const I = ({ n, l, v, ph, tipo = 'text' }) => <label className="campo">{l}<input className="input" type={tipo} name={n} defaultValue={v ?? c[n] ?? ''} placeholder={ph} /></label>
  const A = ({ n, l, v, ph }) => <label className="campo">{l}<textarea className="area" name={n} defaultValue={v ?? c[n] ?? ''} placeholder={ph} /></label>
  return (
    <form action={salvarClienteForm} className="coluna" style={{ gap: 18, maxWidth: 980 }}>
      {c.id && <input type="hidden" name="id" value={c.id} />}
      <div className="cartao coluna" style={{ gap: 14 }}>
        <h2>Básico</h2>
        <div className="grade g3">
          <I n="nome" l="Nome" />
          <I n="nicho" l="Nicho" ph="pilates, restaurante, comex…" />
          <I n="cidade" l="Cidade" />
        </div>
        <div className="grade g3">
          <I n="instagram" l="Instagram" ph="@usuario" />
          <I n="site" l="Site" />
          <I n="drive_url" l="Pasta no Drive" ph="link da pasta" />
        </div>
        <div className="grade g3">
          <label className="campo">Cor do cliente<input className="input" type="color" name="cor" defaultValue={c.cor || '#FF5D21'} style={{ height: 42, padding: 4 }} /></label>
          <label className="campo">Status<select className="sel" name="ativo" defaultValue={c.ativo === false ? 'nao' : 'sim'}><option value="sim">Ativo</option><option value="nao">Inativo</option></select></label>
        </div>
      </div>
      <div className="cartao coluna" style={{ gap: 14 }}>
        <h2>Marca e comunicação</h2>
        <A n="posicionamento" l="Posicionamento" ph="O que a marca quer que pensem dela" />
        <div className="grade g2">
          <A n="tom_de_voz" l="Tom de voz" ph="Próximo, técnico, divertido…" />
          <A n="publico" l="Público" ph="Quem compra, idade, dores" />
        </div>
        <div className="grade g2">
          <I n="manual_cores" l="Cores (vírgula)" v={(m.cores || []).join(', ')} ph="#1C2B25, #A8C4B5" />
          <I n="manual_fontes" l="Fontes (vírgula)" v={(m.fontes || []).join(', ')} />
        </div>
        <div className="grade g2">
          <A n="manual_regras" l="Regras da marca" v={m.regras || ''} />
          <A n="manual_nao_fazer" l="Não fazer de jeito nenhum" v={m.nao_fazer || ''} />
        </div>
      </div>
      <div className="cartao coluna" style={{ gap: 14 }}>
        <h2>Metas do mês (do contrato)</h2>
        <div className="grade g4">
          <I n="meta_videos" l="Vídeos/mês" tipo="number" v={c.metas?.videos ?? ''} />
          <I n="meta_posts" l="Posts/mês" tipo="number" v={c.metas?.posts ?? ''} />
          <I n="meta_carrosseis" l="Carrosséis/mês" tipo="number" v={c.metas?.carrosseis ?? ''} />
          <I n="meta_stories" l="Stories/mês" tipo="number" v={c.metas?.stories ?? ''} />
        </div>
        <A n="concorrentes_txt" l="Concorrentes (um por linha: Nome | @instagram | observação)" v={(c.concorrentes || []).map((x) => [x.nome, x.instagram, x.obs].filter(Boolean).join(' | ')).join('\n')} />
      </div>
      <div className="cartao coluna" style={{ gap: 14 }}>
        <h2>Contrato e operação</h2>
        <A n="entregas" l="Entregas do contrato" ph="8 vídeos/mês, 12 posts, 1 captação…" />
        <A n="acessos" l="Acessos" ph="Onde ficam os logins (não cole senhas aqui)" />
        <A n="notas" l="Anotações" />
      </div>
      <div className="linha">
        <button className="btn prim">Salvar cliente</button>
        <Link href={c.id ? `/clientes/${c.id}` : '/clientes'} className="btn fantasma">Cancelar</Link>
      </div>
    </form>
  )
}
