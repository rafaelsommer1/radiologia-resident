-- Revisões em Radiologia: rode uma vez no Supabase (SQL Editor → New query → cole e execute).
-- Usa o mesmo projeto e o mesmo login do Neurorradio. Não altera a tabela "estado".

-- 1) Quem pode ver o painel dos residentes
create table if not exists public.rev_admins (email text primary key);
alter table public.rev_admins enable row level security;  -- ninguém lê pela API

create or replace function public.rev_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rev_admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;
revoke all on function public.rev_is_admin() from public;
grant execute on function public.rev_is_admin() to authenticated;

-- 2) Perfil de cada residente (nome que aparece no painel)
create table if not exists public.rev_perfis (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  nome text not null,
  inicio date not null default current_date,
  capitulos jsonb not null default '{}'::jsonb, -- {"neuro.8": "2026-12-17"} capítulos concluídos
  atualizado timestamptz not null default now()
);
alter table public.rev_perfis add column if not exists capitulos jsonb not null default '{}'::jsonb;
alter table public.rev_perfis enable row level security;

-- 3) Uma linha por residente e questão (revisão espaçada e histórico)
create table if not exists public.rev_respostas (
  user_id uuid not null references auth.users(id) on delete cascade,
  qid text not null,
  area text, tema text,
  acertos int not null default 0, erros int not null default 0,
  intervalo int not null default 0, ef real not null default 2.5,
  proxima date, ultima date,
  ult jsonb, hist jsonb not null default '{}'::jsonb,
  atualizado timestamptz not null default now(),
  primary key (user_id, qid)
);
alter table public.rev_respostas enable row level security;

-- Cada pessoa lê e grava só o que é dela; o preceptor (rev_admins) lê tudo.
do $$ declare t text; begin
  foreach t in array array['rev_perfis','rev_respostas'] loop
    execute format('drop policy if exists "le o proprio" on public.%I', t);
    execute format('create policy "le o proprio" on public.%I for select using (auth.uid() = user_id or public.rev_is_admin())', t);
    execute format('drop policy if exists "cria o proprio" on public.%I', t);
    execute format('create policy "cria o proprio" on public.%I for insert with check (auth.uid() = user_id)', t);
    execute format('drop policy if exists "atualiza o proprio" on public.%I', t);
    execute format('create policy "atualiza o proprio" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- 4) TROQUE pelo e-mail com que você entra no app e rode esta linha:
-- insert into public.rev_admins (email) values ('seu-email@exemplo.com');

-- 5) Revisão das questões sinalizadas pelos residentes. Rode este bloco uma vez.
-- Função só de leitura: devolve as sinalizações ativas SEM identificar o residente (sem e-mail nem user_id)
-- e só responde a quem tem a chave. Aqui fica apenas o hash da chave, que não permite descobri-la.
create or replace function public.rev_sinalizadas(chave text)
returns table (questao text, enviada timestamptz, detalhe jsonb)
language sql stable security definer set search_path = pg_catalog, public as $$
  select substr(r.qid, 5), r.atualizado,
         jsonb_build_object('em', r.ult->'em', 'motivo', r.ult->'motivo', 'txt', left(r.ult->>'txt', 600), 'i', r.ult->'i', 'v', r.ult->'v')
  from public.rev_respostas r
  where encode(sha256(convert_to(chave, 'UTF8')), 'hex') = '735a96838604718711d5465f06a3a7558a541cee8580554450bd468c08b0f4a9'
    and r.qid like 'sin.%' and r.ult->>'on' = 'true'
  order by r.atualizado;
$$;
revoke all on function public.rev_sinalizadas(text) from public;
grant execute on function public.rev_sinalizadas(text) to anon, authenticated;
