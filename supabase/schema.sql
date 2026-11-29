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

-- Categorização automática: resumo, marca de "já organizado" e funções usadas pelo servidor.
alter table public.items add column if not exists summary text;
alter table public.items add column if not exists ai_at timestamptz;

-- Dono pelo login do app ou pelo token do Atalho/extensão.
create or replace function public.owner_of(p_token text) returns uuid
language sql security definer set search_path = '' stable as $$
  select coalesce(
    auth.uid(),
    (select t.user_id from public.api_tokens t
      where p_token is not null and t.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex'))
  );
$$;

-- Pastas e etiquetas mais usadas, para a IA reaproveitar.
create or replace function public.ai_context(p_token text default null) returns jsonb
language plpgsql security definer set search_path = '' stable as $$
declare v_user uuid := public.owner_of(p_token);
begin
  if v_user is null then raise exception 'sem permissão' using errcode = '28000'; end if;
  return jsonb_build_object(
    'folders', coalesce((select jsonb_agg(f.name order by f.created_at) from public.folders f where f.user_id = v_user), '[]'::jsonb),
    'tags', coalesce((select jsonb_agg(t) from (
        select tag as t from public.items i, unnest(i.tags) tag
        where i.user_id = v_user group by tag order by count(*) desc limit 60) s), '[]'::jsonb)
  );
end;
$$;

-- Aplica o resultado da IA num item. Não tira o item de uma pasta que você escolheu.
create or replace function public.apply_ai(
  p_item uuid,
  p_token text default null,
  p_folder text default null,
  p_create_folder boolean default true,
  p_tags text[] default '{}',
  p_summary text default null,
  p_title text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.owner_of(p_token);
  v_folder uuid;
  v_name text := nullif(btrim(left(p_folder, 40)), '');
begin
  if v_user is null or not exists (select 1 from public.items where id = p_item and user_id = v_user) then
    raise exception 'sem permissão' using errcode = '28000';
  end if;
  if v_name is not null then
    select id into v_folder from public.folders where user_id = v_user and lower(name) = lower(v_name) limit 1;
    if v_folder is null and p_create_folder then
      insert into public.folders (user_id, name) values (v_user, v_name) returning id into v_folder;
    end if;
  end if;
  update public.items i set
    folder_id = coalesce(i.folder_id, v_folder),
    tags = (select coalesce(array_agg(distinct t), '{}') from unnest(i.tags || coalesce(p_tags, '{}')) t where btrim(t) <> ''),
    summary = coalesce(nullif(btrim(p_summary), ''), i.summary),
    title = coalesce(nullif(btrim(p_title), ''), i.title),
    ai_at = now()
  where i.id = p_item;
end;
$$;

revoke all on function public.owner_of from public;
revoke all on function public.ai_context from public;
revoke all on function public.apply_ai from public;
grant execute on function public.ai_context to anon, authenticated;
grant execute on function public.apply_ai to anon, authenticated;

-- Conversas do Chat salvas (sessões).
create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'Nova conversa',
  item_id uuid references public.items (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chat_sessions_user_idx on public.chat_sessions (user_id, updated_at desc);
alter table public.chat_sessions enable row level security;
drop policy if exists "dono vê e edita as próprias conversas" on public.chat_sessions;
create policy "dono vê e edita as próprias conversas" on public.chat_sessions
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  sources jsonb,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_session_idx on public.chat_messages (session_id, id);
alter table public.chat_messages enable row level security;
drop policy if exists "dono vê e edita as próprias mensagens" on public.chat_messages;
create policy "dono vê e edita as próprias mensagens" on public.chat_messages
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
