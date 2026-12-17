alter table public.chats
  add column deleted boolean not null default false,
  alter column document drop not null,
  drop constraint chat_document_envelope,
  add constraint chat_document_envelope check (
    case when deleted then document is null and generation is null and title = 'Deleted chat'
    else (
      jsonb_typeof(document) is not distinct from 'object'
      and document -> 'schemaVersion' is not distinct from '1'::jsonb
      and jsonb_typeof(document -> 'rootTurnId') is not distinct from 'string'
      and (document ->> 'rootTurnId') ~ '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$'
      and jsonb_typeof(document -> 'turns') is not distinct from 'object'
      and jsonb_typeof(document -> 'replies') is not distinct from 'object'
      and jsonb_typeof((document -> 'turns') -> (document ->> 'rootTurnId')) is not distinct from 'object'
      and octet_length(document::text) <= 450000
    ) end
  );

alter policy read_own_chats on public.chats
  using (owner_id = (select auth.uid()) and not deleted);

-- Retain the ID to reserve it against import replay and stale generation requests.
create function public.reject_deleted_chat_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'Chat not found' using errcode = 'P0002';
end;
$$;
create trigger chats_prevent_restore before update on public.chats
  for each row when (old.deleted) execute function public.reject_deleted_chat_update();

create function public.delete_chat(p_chat_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
begin
  if v_owner is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  update public.chats set deleted = true, title = 'Deleted chat', document = null, generation = null
    where owner_id = v_owner and chat_id = p_chat_id and not deleted;
  if not found and not exists (
    select 1 from public.chats where owner_id = v_owner and chat_id = p_chat_id and deleted
  ) then raise exception 'Chat not found' using errcode = 'P0002'; end if;
end;
$$;
revoke execute on function public.reject_deleted_chat_update() from public, anon, authenticated;
revoke execute on function public.delete_chat(uuid) from public, anon;
grant execute on function public.delete_chat(uuid) to authenticated;
