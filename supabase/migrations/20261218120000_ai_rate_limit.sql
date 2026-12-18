-- Rate limit de l'agent IA (Edge Function search-filters).
-- RLS activée sans aucune policy : seule la clé service role (côté serveur) y accède.
create table if not exists public.ai_requests (
  id         bigint generated always as identity primary key,
  ip         text        not null,
  created_at timestamptz not null default now()
);

create index if not exists ai_requests_ip_created_at_idx
  on public.ai_requests (ip, created_at);

alter table public.ai_requests enable row level security;

-- Marque sans aucun plat : apparaissait comme filtre vide.
delete from public.brands b
where b.name = 'Burger King'
  and not exists (select 1 from public.dishes d where d.brand_id = b.id);
