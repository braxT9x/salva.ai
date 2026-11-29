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
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
