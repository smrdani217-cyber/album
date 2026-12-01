-- Execute este script no SQL Editor do seu projeto Supabase.
-- Ele cria o álbum compartilhado e protege o acesso para usuários autenticados.
-- As fotos ficam no bucket "couple-photos".

create extension if not exists "pgcrypto";

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  file_name text not null,
  caption text default '',
  taken_on date,
  favorite boolean not null default false,
  uploaded_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.memories enable row level security;

drop policy if exists "Authenticated users can view memories" on public.memories;
create policy "Authenticated users can view memories"
on public.memories for select to authenticated using (true);

drop policy if exists "Authenticated users can add memories" on public.memories;
create policy "Authenticated users can add memories"
on public.memories for insert to authenticated with check (auth.uid() = uploaded_by);

drop policy if exists "Authenticated users can update memories" on public.memories;
create policy "Authenticated users can update memories"
on public.memories for update to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can delete memories" on public.memories;
create policy "Authenticated users can delete memories"
on public.memories for delete to authenticated using (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('couple-photos', 'couple-photos', false, 12582912, array['image/jpeg','image/png','image/webp','image/gif','image/heic'])
on conflict (id) do update set public = false, file_size_limit = 12582912;

drop policy if exists "Authenticated users can view couple photos" on storage.objects;
create policy "Authenticated users can view couple photos"
on storage.objects for select to authenticated
using (bucket_id = 'couple-photos');

drop policy if exists "Authenticated users can upload couple photos" on storage.objects;
create policy "Authenticated users can upload couple photos"
on storage.objects for insert to authenticated
with check (bucket_id = 'couple-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Authenticated users can delete couple photos" on storage.objects;
create policy "Authenticated users can delete couple photos"
on storage.objects for delete to authenticated
using (bucket_id = 'couple-photos');

drop policy if exists "Authenticated users can update couple photos" on storage.objects;
create policy "Authenticated users can update couple photos"
on storage.objects for update to authenticated
using (bucket_id = 'couple-photos')
with check (bucket_id = 'couple-photos');
