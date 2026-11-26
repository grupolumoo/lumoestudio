import { createClient } from '@supabase/supabase-js'

// Chave secreta: só roda no servidor (MCP e board público). Nunca no navegador.
let cache
export function supabaseAdmin() {
  if (!cache) {
    cache = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return cache
}
