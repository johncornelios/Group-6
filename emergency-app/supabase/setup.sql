-- Run this in Supabase SQL Editor for the Community Response app.
-- Anonymous sign-in must also be enabled in Authentication > Providers.

create table if not exists public.incidents (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  photo_path text not null,
  captured_at timestamptz
);

alter table public.incidents enable row level security;

drop policy if exists "Users can view their own incidents" on public.incidents;
create policy "Users can view their own incidents"
  on public.incidents for select to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "Users can insert their own incidents" on public.incidents;
create policy "Users can insert their own incidents"
  on public.incidents for insert to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Users can update their own incidents" on public.incidents;
create policy "Users can update their own incidents"
  on public.incidents for update to authenticated
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Users can delete their own incidents" on public.incidents;
create policy "Users can delete their own incidents"
  on public.incidents for delete to authenticated
  using (auth.uid() = owner_id);

insert into storage.buckets (id, name, public)
values ('incident-evidence', 'incident-evidence', false)
on conflict (id) do nothing;

drop policy if exists "Users can upload their own evidence" on storage.objects;
create policy "Users can upload their own evidence"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'incident-evidence' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can read their own evidence" on storage.objects;
create policy "Users can read their own evidence"
  on storage.objects for select to authenticated
  using (bucket_id = 'incident-evidence' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can update their own evidence" on storage.objects;
create policy "Users can update their own evidence"
  on storage.objects for update to authenticated
  using (bucket_id = 'incident-evidence' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can delete their own evidence" on storage.objects;
create policy "Users can delete their own evidence"
  on storage.objects for delete to authenticated
  using (bucket_id = 'incident-evidence' and (storage.foldername(name))[1] = auth.uid()::text);
