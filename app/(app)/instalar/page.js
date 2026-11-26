import { Copiar } from '@/components/Cliente'
import { siteUrl } from '@/lib/util'

export default function Instalar() {
  const base = siteUrl() || 'https://lumoestudio.vercel.app'
  const urlAtalho = `${base}/compartilhar?url=`
  return (
    <div style={{ maxWidth: 820 }}>
      <div className="sobre">App no celular</div>
      <h1>Viu um Reels bom? <span className="laranja">Compartilhar → Lumo.</span></h1>
      <p className="sub">Instale o Estúdio no celular uma vez. Depois é só compartilhar qualquer post do Instagram, TikTok, YouTube ou Pinterest direto pra caixa de entrada.</p>

      <div className="cartao mt coluna">
        <h2>Android (Chrome)</h2>
        <ol style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Abra <b>{base.replace('https://', '')}</b> no Chrome do celular e entre com seu login.</li>
          <li>Toque nos <b>⋮</b> → <b>Instalar app</b> (ou "Adicionar à tela inicial").</li>
          <li>Pronto: no Instagram/TikTok, toque em <b>Compartilhar</b> → <b>Lumo</b>. O link cai na caixa na hora.</li>
        </ol>
      </div>

      <div className="cartao mt coluna">
        <h2>iPhone (Safari + Atalhos)</h2>
        <p style={{ margin: 0 }}>O iPhone não deixa site aparecer no Compartilhar, então usamos um <b>Atalho</b> (leva 1 minuto):</p>
        <ol style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>No Safari, abra o Estúdio, faça login e toque em <b>Compartilhar → Adicionar à Tela de Início</b>.</li>
          <li>Abra o app <b>Atalhos</b> → <b>+</b> → nome: <b>Salvar na Lumo</b>.</li>
          <li>Toque em <b>ⓘ</b> e ligue <b>Mostrar na Folha de Compartilhamento</b> (tipos: URLs e Texto).</li>
          <li>Adicione a ação <b>Abrir URLs</b> com o texto abaixo e, no fim, a variável <b>Entrada do Atalho</b>:</li>
        </ol>
        <div className="comando"><code style={{ border: 0, padding: 0, wordBreak: 'break-all' }}>{urlAtalho}[Entrada do Atalho]</code><Copiar texto={urlAtalho} rotulo="Copiar início" /></div>
        <p className="sub" style={{ margin: 0 }}>Depois é só tocar em Compartilhar → <b>Salvar na Lumo</b> em qualquer app.</p>
      </div>

      <div className="cartao mt">
        <h2>No computador</h2>
        <p style={{ margin: 0 }}>No Chrome, clique no ícone de instalar na barra de endereço pra ter o Estúdio como app. Pra salvar refs, cole o link na <b>Caixa de entrada</b>.</p>
      </div>
    </div>
  )
}
