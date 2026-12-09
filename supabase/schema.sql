-- Favoritei Tudo · repositório de links
-- Rode este arquivo inteiro no Supabase: SQL Editor → New query → colar → Run.

-- 1. Tabelas -----------------------------------------------------------------
create table if not exists public.secoes (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null,
  subtitulo   text,
  ordem       int  not null default 0,
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now()
);

create table if not exists public.produtos (
  id          uuid primary key default gen_random_uuid(),
  secao_id    uuid references public.secoes(id) on delete set null,
  nome        text not null,
  link        text not null check (link ~* '^https?://'),
  foto_url    text,
  destaque    boolean not null default false,
  ordem       int  not null default 0,
  ativo       boolean not null default true,
  cliques     int  not null default 0,
  criado_em   timestamptz not null default now()
);

create index if not exists produtos_secao_idx on public.produtos (secao_id, ordem);

-- 2. Segurança (RLS) ----------------------------------------------------------
-- Visitantes só leem o que está ativo. Só quem faz login (você) edita.
alter table public.secoes   enable row level security;
alter table public.produtos enable row level security;

drop policy if exists "ler secoes ativas"   on public.secoes;
drop policy if exists "ler produtos ativos" on public.produtos;
drop policy if exists "admin secoes"        on public.secoes;
drop policy if exists "admin produtos"      on public.produtos;

create policy "ler secoes ativas"   on public.secoes   for select using (ativo or auth.role() = 'authenticated');
create policy "ler produtos ativos" on public.produtos for select using (ativo or auth.role() = 'authenticated');
create policy "admin secoes"   on public.secoes   for all to authenticated using (true) with check (true);
create policy "admin produtos" on public.produtos for all to authenticated using (true) with check (true);

-- 3. Contador de cliques (visitante não consegue editar nada além disso) ------
create or replace function public.registrar_clique(produto uuid)
returns void language sql security definer set search_path = public as $$
  update public.produtos set cliques = cliques + 1 where id = produto and ativo;
$$;
grant execute on function public.registrar_clique(uuid) to anon, authenticated;

-- 4. Fotos (Storage) -----------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;

drop policy if exists "fotos publicas"  on storage.objects;
drop policy if exists "admin envia fotos" on storage.objects;
drop policy if exists "admin apaga fotos" on storage.objects;
create policy "fotos publicas"    on storage.objects for select using (bucket_id = 'fotos');
create policy "admin envia fotos" on storage.objects for insert to authenticated with check (bucket_id = 'fotos');
create policy "admin apaga fotos" on storage.objects for delete to authenticated using (bucket_id = 'fotos');

-- 5. Conteúdo inicial ----------------------------------------------------------
-- As fotos iniciais ficam no próprio site (/img/...). Depois você troca pelo painel.
with s as (
  insert into public.secoes (titulo, subtitulo, ordem)
  values ('Presentes pro namorado gamer', 'do vídeo "meu namorado sumiu no GTA 6"', 1)
  returning id
)
insert into public.produtos (secao_id, nome, link, foto_url, ordem, destaque)
select s.id, p.nome, p.link, p.foto, p.ordem, p.destaque from s, (values
  ('Kit mouse gamer + mousepad LED RGB', 'https://s.shopee.com.br/2gDKnsYeqo', '/img/kit-v2.webp', 1, true),
  ('Mousepad grande com apoio de pulso', 'https://s.shopee.com.br/4qHpNtq03l', '/img/pad-v2.webp', 2, false),
  ('Suporte pra 2 controles + headset',  'https://s.shopee.com.br/20xe0i92nZ', '/img/suporte-v2.webp', 3, false),
  ('Mouse sem fio com luz',              'https://s.shopee.com.br/5VXWBA47EF', '/img/mouse-v2.webp', 4, false)
) as p(nome, link, foto, ordem, destaque);

with s as (
  insert into public.secoes (titulo, subtitulo, ordem)
  values ('Natal', 'pra deixar a casa piscando', 2)
  returning id
)
insert into public.produtos (secao_id, nome, link, ordem)
select s.id, 'Pisca-pisca de Natal, 100 LEDs, 10 m', 'https://s.shopee.com.br/AUwC8EEmOJ', 1 from s;
