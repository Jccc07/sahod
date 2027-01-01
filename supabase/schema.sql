create table public.budgets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  version int not null default 1
);
alter table public.budgets enable row level security;
create policy "own budget only" on public.budgets for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update on public.budgets to authenticated;
