-- Reuse the administrator check already used by the dashboard's SELECT policy.
begin;
alter table public.wedding_rsvps enable row level security;
revoke delete on public.wedding_rsvps from public, anon;
grant delete on public.wedding_rsvps to authenticated;

-- Keep the admin requirement even if another permissive policy applies.
drop policy if exists wedding_rsvps_delete_admin_required on public.wedding_rsvps;
drop policy if exists wedding_rsvps_delete_admin on public.wedding_rsvps;
create policy wedding_rsvps_delete_admin_required on public.wedding_rsvps
  as restrictive for delete to authenticated
  using ((select public.is_wedding_admin()) is true);
create policy wedding_rsvps_delete_admin on public.wedding_rsvps
  for delete to authenticated
  using ((select public.is_wedding_admin()) is true);
commit;
