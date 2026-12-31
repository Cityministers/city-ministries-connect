create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  profession text not null default '' check (char_length(profession) <= 80),
  gifts jsonb not null default '[]'::jsonb check (jsonb_typeof(gifts) = 'array'),
  phone text not null default '' check (char_length(phone) <= 30),
  email text not null default '' check (char_length(email) <= 120),
  notes text not null default '' check (char_length(notes) <= 2000),
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index contacts_owner_name_idx on public.contacts (owner_id, name, id);

alter table public.contacts enable row level security;

revoke all on public.contacts from anon;
grant select, insert, update, delete on public.contacts to authenticated;
grant all on public.contacts to service_role;

create policy "Members read their own contacts" on public.contacts
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Members add their own contacts" on public.contacts
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Members change their own contacts" on public.contacts
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Members delete their own contacts" on public.contacts
  for delete to authenticated using (owner_id = (select auth.uid()));

create trigger contacts_set_updated_at before update on public.contacts
  for each row execute function public.update_updated_at_column();