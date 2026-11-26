# Lumo Estúdio

Sistema criativo da Lumo: caixa de entrada universal, banco de referências, fichas dos clientes, boards de aprovação, modo captação e radar de trends. A IA roda pelo Claude via MCP, sem custo de API.

Stack: Next.js na Vercel e Supabase (banco, login e arquivos). Tudo no plano gratuito.

---

## Colocar no ar (uma vez só, ~15 min)

### 1. Supabase: criar o banco
1. Abra o projeto `rambacqpxodhnrhiwsjj` no Supabase.
2. Vá em **SQL Editor → New query**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Vá em **Authentication → Sign In / Providers** e **desligue “Allow new users to sign up”**. Isso é importante: só quem vocês criarem consegue entrar.
4. Vá em **Authentication → Users → Add user** e crie o login de cada pessoa da equipe (e-mail e senha, com “Auto confirm” marcado).
5. Vá em **Project Settings → API Keys** e copie:
   - a chave **anon / publishable**
   - a chave **service_role / secret** (essa é secreta: só vai na Vercel)

### 2. Vercel: publicar
1. Na Vercel: **Add New → Project** e importe o repositório `grupolumoo/lumoestudio`.
2. Em **Environment Variables**, adicione:

| Nome | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://rambacqpxodhnrhiwsjj.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave anon/publishable |
| `SUPABASE_SERVICE_ROLE_KEY` | chave service_role/secret |
| `MCP_TOKEN` | uma senha longa e aleatória (40+ caracteres, só letras e números) |
| `NEXT_PUBLIC_SITE_URL` | o endereço que a Vercel der, sem barra no fim (ex.: `https://lumoestudio.vercel.app`) |
| `TEAM_EMAILS` | opcional: e-mails da equipe separados por vírgula |

3. Clique em **Deploy**. Se você só descobrir o endereço depois, ajuste `NEXT_PUBLIC_SITE_URL` e faça **Redeploy**.

### 3. Claude: conectar o cérebro
1. Entre no Estúdio e abra **Conectar Claude** no menu. A URL do MCP está lá, pronta pra copiar.
2. No Claude: **Configurações → Conectores → Adicionar conector personalizado**, nome `Lumo Estúdio`, cole a URL e escolha sem login.
3. Opcional: adicione também o vidIQ (`https://mcp.vidiq.com/mcp`) para trends e análise de vídeo.

---

## Como usar no dia a dia
- **Viu algo bom?** Cola o link na **Caixa de entrada** (dá pra colar vários de uma vez).
- **No Claude:** “Processa a caixa de entrada do Lumo Estúdio.” Ele analisa cada ref, escreve a receita de gravação, dá a viabilidade e a nota de encaixe com cada cliente.
- **Antes de ir ao cliente:** monte um **Board**, mande o link e o cliente aprova ou reprova cada ideia, sem login.
- **No set:** abra a **Captação** no celular e vá marcando os takes. Salva sozinho.
- **Toda semana:** “Roda o radar de trends do Lumo Estúdio.”

## Estrutura
- `app/(app)/`: telas da equipe (protegidas por login)
- `app/b/[token]`: board público para o cliente
- `app/api/mcp`: servidor MCP (protegido pelo `MCP_TOKEN`)
- `lib/dados.js`: todas as operações do banco, usadas pelas telas e pelo MCP
- `lib/mcp.js`: ferramentas do Claude e o guia de como processar refs
- `supabase/schema.sql`: banco completo (pode rodar de novo sem perder dados)
