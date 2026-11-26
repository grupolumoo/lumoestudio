-- ============================================================
-- LUMO ESTÚDIO — módulos novos (entregas, carrosséis, calendário)
-- Pode rodar mais de uma vez.
-- ============================================================

-- Clientes: metas do contrato e concorrentes
alter table public.clientes add column if not exists metas jsonb not null default '{}'::jsonb;        -- {videos: 10, posts: 12, carrosseis: 4, stories: 0}
alter table public.clientes add column if not exists concorrentes jsonb not null default '[]'::jsonb; -- [{nome, instagram, site, obs}]
alter table public.clientes add column if not exists mlabs_perfil text;                                -- id do perfil no mLabs

-- ---------------- ENTREGAS (o que já fizemos pro cliente) ----------------
create table if not exists public.entregas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  titulo text not null,
  tipo text,                -- reels | carrossel | post | story | video | foto | outro
  mes date,                 -- primeiro dia do mês de referência
  publicado_em timestamptz,
  link text,                -- link do post publicado
  drive_url text,           -- arquivo/pasta no Drive
  thumb_url text,
  legenda text,
  metricas jsonb not null default '{}'::jsonb,  -- {alcance, impressoes, curtidas, comentarios, salvos, compartilhamentos, views, engajamento}
  destaque boolean not null default false,       -- performou acima da média
  origem text default 'manual',                  -- mlabs | drive | manual
  externo_id text,                               -- id no mLabs/Drive (evita duplicar)
  notas text,
  criado_em timestamptz not null default now(),
  unique (origem, externo_id)
);
create index if not exists entregas_cliente_idx on public.entregas(cliente_id, mes desc);

-- ---------------- CARROSSÉIS ----------------
create table if not exists public.carrosseis (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references public.clientes(id) on delete set null,
  titulo text not null,
  formato text not null default '4:5',   -- 4:5 | 1:1 | 9:16
  status text not null default 'rascunho', -- rascunho | aprovado | publicado
  legenda text,
  slides jsonb not null default '[]'::jsonb, -- [{id, layout, titulo, texto, itens[], numero, imagem, fundo}]
  estilo jsonb not null default '{}'::jsonb, -- sobrescreve o manual: {fundo, texto, destaque, fonte_titulo, fonte_texto}
  referencia_id uuid references public.referencias(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------------- CALENDÁRIO ----------------
create table if not exists public.calendario (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  data date not null,
  titulo text not null,
  formato text,                -- reels | carrossel | post | story | video
  status text not null default 'ideia', -- ideia | roteiro | gravado | editando | aprovado | publicado
  descricao text,
  referencia_id uuid references public.referencias(id) on delete set null,
  captacao_id uuid references public.captacoes(id) on delete set null,
  carrossel_id uuid references public.carrosseis(id) on delete set null,
  trend_id uuid references public.trends(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists calendario_data_idx on public.calendario(data, cliente_id);

-- ---------------- SEGURANÇA ----------------
alter table public.entregas enable row level security;
alter table public.carrosseis enable row level security;
alter table public.calendario enable row level security;
do $$
declare t text;
begin
  foreach t in array array['entregas','carrosseis','calendario'] loop
    execute format('drop policy if exists "equipe" on public.%I', t);
    execute format('create policy "equipe" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

grant select, insert, update, delete on public.entregas, public.carrosseis, public.calendario to authenticated, service_role;
revoke all on public.entregas, public.carrosseis, public.calendario from anon;
