-- SALVA AÍ: rode este arquivo no Supabase (SQL Editor > New query > Run)

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  source text not null default 'web',
  title text,
  description text,
  content text,
  author text,
  image_url text,
  site_name text,
  note text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists items_user_created_idx on public.items (user_id, created_at desc);
create index if not exists items_tags_idx on public.items using gin (tags);

alter table public.items enable row level security;

drop policy if exists "dono vê e edita os próprios itens" on public.items;
create policy "dono vê e edita os próprios itens" on public.items
  for all
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Tokens para salvar de fora do app (Atalho do iPhone e extensão do Chrome).
-- Guardamos só o hash SHA-256 do token, nunca o token em si.
create table if not exists public.api_tokens (
  token_hash text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  label text,
  created_at timestamptz not null default now()
);
alter table public.api_tokens enable row level security;
-- Sem políticas: ninguém lê esta tabela pela API; só a função abaixo.

create or replace function public.save_item(
  p_token text,
  p_url text,
  p_source text default 'web',
  p_title text default null,
  p_description text default null,
  p_content text default null,
  p_author text default null,
  p_image_url text default null,
  p_site_name text default null,
  p_note text default null,
  p_tags text[] default '{}'
) returns table (id uuid, title text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  select t.user_id into v_user
  from public.api_tokens t
  where t.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');

  if v_user is null then
    raise exception 'token inválido' using errcode = '28000';
  end if;

  return query
  insert into public.items (user_id, url, source, title, description, content, author, image_url, site_name, note, tags)
  values (v_user, p_url, p_source, p_title, p_description, p_content, p_author, p_image_url, p_site_name, p_note, coalesce(p_tags, '{}'))
  returning items.id, items.title;
end;
$$;

create or replace function public.token_ok(p_token text) returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.api_tokens t
    where t.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
  );
$$;

revoke all on function public.token_ok from public;
grant execute on function public.token_ok to anon, authenticated;
revoke all on function public.save_item from public;
grant execute on function public.save_item to anon, authenticated;

-- Passo 2: o próprio app gera e apaga tokens (tela Configurações).
alter table public.api_tokens alter column user_id set default auth.uid();
alter table public.api_tokens add column if not exists id uuid not null default gen_random_uuid() unique;
create policy "dono vê os próprios tokens" on public.api_tokens for select using (user_id = (select auth.uid()));
create policy "dono cria os próprios tokens" on public.api_tokens for insert with check (user_id = (select auth.uid()));
create policy "dono apaga os próprios tokens" on public.api_tokens for delete using (user_id = (select auth.uid()));

-- Pastas (redesign): cada item pode estar em uma pasta.
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  icon text,
  created_at timestamptz not null default now()
);
create index if not exists folders_user_idx on public.folders (user_id, created_at);
alter table public.folders enable row level security;
drop policy if exists "dono vê e edita as próprias pastas" on public.folders;
create policy "dono vê e edita as próprias pastas" on public.folders
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter table public.items add column if not exists folder_id uuid references public.folders (id) on delete set null;
create index if not exists items_folder_idx on public.items (folder_id);
