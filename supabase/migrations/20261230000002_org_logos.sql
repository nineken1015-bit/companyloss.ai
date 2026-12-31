-- Байгууллагын лого: хувийн (public биш) bucket, зөвхөн гишүүд харна.
-- Санхүүгийн баримт хаана ч байршуулагдахгүй: хөтөч дотор л уншина.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('org-logos', 'org-logos', false, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- зам: <organization_id>/<файл>
create policy org_logos_read on storage.objects for select to authenticated
  using (bucket_id = 'org-logos' and exists (select 1 from public.organization_members m
    where m.user_id = auth.uid() and m.organization_id::text = (storage.foldername(name))[1]));
create policy org_logos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'org-logos' and exists (select 1 from public.organization_members m
    where m.user_id = auth.uid() and m.role in ('OWNER', 'ADMIN') and m.organization_id::text = (storage.foldername(name))[1]));
create policy org_logos_update on storage.objects for update to authenticated
  using (bucket_id = 'org-logos' and exists (select 1 from public.organization_members m
    where m.user_id = auth.uid() and m.role in ('OWNER', 'ADMIN') and m.organization_id::text = (storage.foldername(name))[1]));
create policy org_logos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'org-logos' and exists (select 1 from public.organization_members m
    where m.user_id = auth.uid() and m.role in ('OWNER', 'ADMIN') and m.organization_id::text = (storage.foldername(name))[1]));
