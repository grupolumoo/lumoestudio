-- ============================================================
-- LUMO ESTÚDIO — schema do banco
-- Cole TUDO isto no Supabase: SQL Editor → New query → Run.
-- Pode rodar de novo sem medo: só cria o que ainda não existe.
-- ============================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists unaccent with schema extensions;

-- função de busca sem acento (imutável, pra usar em índice/trigger)
create or replace function public.lumo_unaccent(text) returns text
language sql immutable parallel safe as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

-- ---------------- CLIENTES ----------------
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text unique,
  nicho text,
  cidade text,
  instagram text,          -- @usuario ou link
  site text,
  drive_url text,          -- pasta do cliente no Drive
  cor text default '#FF5D21',
  tom_de_voz text,
  publico text,
  posicionamento text,
  manual jsonb not null default '{}'::jsonb,   -- {cores:[], fontes:[], regras:"", nao_fazer:""}
  entregas text,           -- o que está no contrato
  acessos text,            -- logins, onde estão as senhas (NÃO cole senha aqui)
  notas text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------------- REFERÊNCIAS ----------------
create table if not exists public.referencias (
  id uuid primary key default gen_random_uuid(),
  url text,
  plataforma text,         -- instagram | tiktok | youtube | pinterest | behance | facebook | outro
  tipo text,               -- reels | carrossel | post | video | short | anuncio | pin | projeto | story | outro
  status text not null default 'caixa',   -- caixa | processada | arquivada
  titulo text,
  autor text,
  thumb_url text,
  midia_url text,
  nota text,               -- o que quem salvou achou legal
  salvo_por text,
  -- preenchido pela IA (via MCP)
  resumo text,
  gancho text,
  por_que_funciona text,
  formato text,            -- ex: "talking head + b-roll", "POV", "antes e depois"
  estilo_camera text,
  duracao_seg int,
  trilha text,
  transcricao text,
  nichos text[] not null default '{}',
  tags text[] not null default '{}',
  viabilidade text,        -- facil | media | dificil
  viabilidade_motivo text,
  receita jsonb not null default '{}'::jsonb,  -- {takes:[{ordem,descricao,enquadramento,duracao_seg}], equipamento:[], props:[], pessoas:"", locacao:"", tempo_estimado_min:0}
  clientes_match jsonb not null default '[]'::jsonb, -- [{cliente_id, nota(0-10), motivo}]
  favorita boolean not null default false,
  busca tsvector,
  criado_em timestamptz not null default now(),
  processado_em timestamptz,
  atualizado_em timestamptz not null default now()
);

create index if not exists referencias_status_idx on public.referencias(status);
create index if not exists referencias_busca_idx on public.referencias using gin(busca);
create index if not exists referencias_tags_idx on public.referencias using gin(tags);
create index if not exists referencias_nichos_idx on public.referencias using gin(nichos);
create index if not exists referencias_match_idx on public.referencias using gin(clientes_match jsonb_path_ops);

create or replace function public.referencias_busca_tg() returns trigger language plpgsql as $$
begin
  new.busca :=
    setweight(to_tsvector('portuguese', public.lumo_unaccent(coalesce(new.titulo,'') || ' ' || coalesce(new.gancho,''))), 'A') ||
    setweight(to_tsvector('portuguese', public.lumo_unaccent(array_to_string(new.tags,' ') || ' ' || array_to_string(new.nichos,' ') || ' ' || coalesce(new.formato,''))), 'A') ||
    setweight(to_tsvector('portuguese', public.lumo_unaccent(coalesce(new.resumo,'') || ' ' || coalesce(new.por_que_funciona,'') || ' ' || coalesce(new.nota,'') || ' ' || coalesce(new.estilo_camera,'') || ' ' || coalesce(new.autor,''))), 'B') ||
    setweight(to_tsvector('portuguese', public.lumo_unaccent(coalesce(new.transcricao,''))), 'C');
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists referencias_busca on public.referencias;
create trigger referencias_busca before insert or update on public.referencias
for each row execute function public.referencias_busca_tg();

-- ---------------- BOARDS (aprovação do cliente) ----------------
create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  cliente_id uuid references public.clientes(id) on delete set null,
  descricao text,
  token text not null unique default encode(extensions.gen_random_bytes(12), 'hex'),
  status text not null default 'rascunho',  -- rascunho | enviado | respondido
  resposta_geral text,
  respondido_em timestamptz,
  criado_em timestamptz not null default now()
);

create table if not exists public.board_itens (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  referencia_id uuid not null references public.referencias(id) on delete cascade,
  ordem int not null default 0,
  nota_lumo text,          -- como a gente adaptaria pro cliente
  decisao text not null default 'pendente',  -- pendente | aprovado | reprovado
  comentario_cliente text,
  unique(board_id, referencia_id)
);

-- ---------------- CAPTAÇÕES (modo set) ----------------
create table if not exists public.captacoes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  cliente_id uuid references public.clientes(id) on delete set null,
  data date,
  local text,
  status text not null default 'planejada',   -- planejada | gravando | concluida
  objetivo text,
  checklist jsonb not null default '[]'::jsonb,  -- [{item, feito}]
  blocos jsonb not null default '[]'::jsonb,     -- [{id, titulo, referencia_id, fala, obs, takes:[{id, descricao, enquadramento, duracao_seg, feito}]}]
  notas text,
  criado_em timestamptz not null default now()
);

-- ---------------- RADAR DE TRENDS ----------------
create table if not exists public.trends (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text,
  como_usar text,
  plataforma text,
  tipo text,               -- audio | formato | tema | noticia | meme
  url text,
  nichos text[] not null default '{}',
  forca int default 3,     -- 1 a 5
  valida_ate date,
  fonte text,
  criado_em timestamptz not null default now()
);

-- ---------------- SEGURANÇA ----------------
-- Só quem está logado (equipe Lumo) mexe em tudo.
-- O board público e o MCP passam pelo servidor com a chave secreta.
alter table public.clientes enable row level security;
alter table public.referencias enable row level security;
alter table public.boards enable row level security;
alter table public.board_itens enable row level security;
alter table public.captacoes enable row level security;
alter table public.trends enable row level security;

do $$
declare t text;
begin
  foreach t in array array['clientes','referencias','boards','board_itens','captacoes','trends'] loop
    execute format('drop policy if exists "equipe" on public.%I', t);
    execute format('create policy "equipe" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ---------------- ARQUIVOS (prints e vídeos das refs) ----------------
insert into storage.buckets (id, name, public)
values ('midia', 'midia', true)
on conflict (id) do nothing;

drop policy if exists "equipe sobe midia" on storage.objects;
create policy "equipe sobe midia" on storage.objects for insert to authenticated with check (bucket_id = 'midia');
drop policy if exists "equipe edita midia" on storage.objects;
create policy "equipe edita midia" on storage.objects for update to authenticated using (bucket_id = 'midia');
drop policy if exists "equipe apaga midia" on storage.objects;
create policy "equipe apaga midia" on storage.objects for delete to authenticated using (bucket_id = 'midia');

-- ---------------- PERMISSÕES DA API ----------------
-- Projetos novos do Supabase não liberam sozinhos as tabelas criadas por SQL.
-- Só a equipe logada (authenticated) e o servidor (service_role) acessam. Visitante anônimo não.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;
