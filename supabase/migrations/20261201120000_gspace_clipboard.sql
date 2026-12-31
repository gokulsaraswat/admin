-- GSpace shared clipboard: text, links and small images copied on one signed-in device show up live on the others.
-- Each person only ever sees their own rows (RLS). The newest 50 per person are kept.
-- Realtime: the table is added to the supabase_realtime publication so other devices update without refreshing.
-- NOT APPLIED until Gokul approves. Client: Progress/src/features/utilities/clipboard.js.
-- Test by hand after applying: insert as user A, confirm user B cannot select it.

create table public.gspace_clipboard (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('text', 'link', 'image')),
  content text not null check (char_length(content) <= 600000),
  device text check (device is null or char_length(device) <= 80),
  created_at timestamptz not null default now()
);

create index gspace_clipboard_user_created on public.gspace_clipboard (user_id, created_at desc);

alter table public.gspace_clipboard enable row level security;

-- Auto-expose is OFF: without these grants the policies below never get a
-- chance (permission denied for every signed-in user).
revoke all on public.gspace_clipboard from anon, authenticated;
grant select, insert, delete on public.gspace_clipboard to authenticated;

create policy gspace_clipboard_select on public.gspace_clipboard
  for select to authenticated using (user_id = (select auth.uid()));
create policy gspace_clipboard_insert on public.gspace_clipboard
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy gspace_clipboard_delete on public.gspace_clipboard
  for delete to authenticated using (user_id = (select auth.uid()));

create function public.gspace_clipboard_trim() returns trigger
language plpgsql volatile security definer set search_path = '' as $$
begin
  -- Keep the just-inserted row plus the newest 49 others: created_at ties
  -- (same-ms inserts) must never trim the row that triggered this.
  delete from public.gspace_clipboard
  where user_id = new.user_id
    and id <> new.id
    and id in (select id from public.gspace_clipboard
               where user_id = new.user_id and id <> new.id
               order by created_at desc, id desc offset 49);
  return null;
end;
$$;
revoke all on function public.gspace_clipboard_trim() from public, anon, authenticated;

create trigger gspace_clipboard_trim_after_insert
  after insert on public.gspace_clipboard
  for each row execute function public.gspace_clipboard_trim();

alter publication supabase_realtime add table public.gspace_clipboard;
