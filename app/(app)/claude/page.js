import { Copiar } from '@/components/Cliente'
import { siteUrl } from '@/lib/util'

const COMANDOS = [
  'Processa a caixa de entrada do Lumo Estúdio.',
  'Cadastra o cliente X no Lumo Estúdio a partir do Instagram @x e da pasta dele no Drive.',
  'Busca no Lumo Estúdio refs de Reels fáceis de gravar que combinem com a Kavia e monta um board pra ela aprovar.',
  'Monta a captação da Kavia do dia 12 com as refs aprovadas no board, com fala e takes de cada cena.',
  'Roda o radar de trends do Lumo Estúdio pros nichos dos nossos clientes.',
  'Recalcula o encaixe de todas as refs com o cliente novo X.',
]

export default function Claude() {
  const token = process.env.MCP_TOKEN || ''
  const base = siteUrl() || 'https://SEU-SITE.vercel.app'
  const url = token ? `${base}/api/mcp/${token}` : null
  return (
    <div style={{ maxWidth: 880 }}>
      <div className="sobre">Conectar o Claude</div>
      <h1>O cérebro do Estúdio</h1>
      <p className="sub">O Claude lê e escreve aqui pelo MCP. A IA usa o plano de vocês no Claude, então não tem custo de API.</p>

      <div className="cartao mt coluna">
        <h2>1. Adicionar o conector (uma vez só)</h2>
        <p style={{ margin: 0 }}>No Claude: <b>Configurações → Conectores → Adicionar conector personalizado</b>. Nome: <code>Lumo Estúdio</code>. Cole a URL abaixo e escolha <b>sem login</b>.</p>
        {url ? (
          <div className="comando"><code style={{ wordBreak: 'break-all', border: 0, padding: 0 }}>{url}</code><Copiar texto={url} rotulo="Copiar URL" /></div>
        ) : <div className="aviso">Falta configurar <code>MCP_TOKEN</code> na Vercel.</div>}
        <p className="sub" style={{ margin: 0 }}>Essa URL é a senha do Estúdio. Não mande pra ninguém de fora da equipe.</p>
      </div>

      <div className="cartao mt coluna">
        <h2>2. Pedir em linguagem normal</h2>
        {COMANDOS.map((c) => (
          <div key={c} className="comando"><span>{c}</span><Copiar texto={c} /></div>
        ))}
      </div>

      <div className="cartao mt">
        <h2>3. Outros conectores que somam</h2>
        <p style={{ margin: 0 }}><b>vidIQ</b> (<code>https://mcp.vidiq.com/mcp</code>): trends e análise de vídeos do YouTube, Instagram e TikTok. No plano grátis são 150 créditos/mês. <b>mLabs</b> e <b>Google Drive</b>, que vocês já têm: métricas, posts que performaram e arquivos de cada cliente.</p>
      </div>
    </div>
  )
}
