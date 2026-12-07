import { createHmac, timingSafeEqual } from 'node:crypto'
import { siteUrl } from './util'

// Link público da captação pro cliente aprovar: /r/<id>.<assinatura>.
// A assinatura vem de um segredo do servidor, então não precisa de coluna nova no banco
// e ninguém consegue adivinhar o link de outra captação.
function segredo() {
  return process.env.LINK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.MCP_TOKEN || ''
}

function assinar(id) {
  return createHmac('sha256', segredo()).update('captacao:' + id).digest('hex').slice(0, 20)
}

export function tokenCaptacao(id) {
  return `${id}.${assinar(id)}`
}

export function linkCaptacaoCliente(id) {
  return `${siteUrl()}/r/${tokenCaptacao(id)}`
}

// Devolve o id da captação se o token for válido; senão null.
export function idDoToken(token) {
  const m = /^([0-9a-f-]{36})\.([0-9a-f]{20})$/i.exec(String(token || ''))
  if (!m || !segredo()) return null
  const esperado = Buffer.from(assinar(m[1]))
  const veio = Buffer.from(m[2].toLowerCase())
  if (esperado.length !== veio.length || !timingSafeEqual(esperado, veio)) return null
  return m[1]
}
