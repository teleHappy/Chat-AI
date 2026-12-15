create table public.chats (
  owner_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid not null,
  title text not null check (length(title) between 1 and 72 and title !~ '[\r\n]'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revision integer not null default 1 check (revision > 0),
  document jsonb not null,
  generation jsonb,
  primary key (owner_id, chat_id),
  constraint chat_document_envelope check (
    jsonb_typeof(document) = 'object'
    and document -> 'schemaVersion' is not distinct from '1'::jsonb
    and jsonb_typeof(document -> 'rootTurnId') is not distinct from 'string'
    and (document ->> 'rootTurnId') ~ '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$'
    and jsonb_typeof(document -> 'turns') is not distinct from 'object'
    and jsonb_typeof(document -> 'replies') is not distinct from 'object'
    and jsonb_typeof((document -> 'turns') -> (document ->> 'rootTurnId')) is not distinct from 'object'
    and octet_length(document::text) <= 450000
  )
);

create index chats_owner_modified on public.chats (owner_id, updated_at desc, chat_id desc);
alter table public.chats enable row level security;
revoke all on public.chats from public, anon, authenticated;
grant select on public.chats to authenticated;
create policy read_own_chats on public.chats for select to authenticated using (owner_id = (select auth.uid()));

create function public.write_chat(
  p_chat_id uuid, p_operation text, p_revision integer, p_title text,
  p_document jsonb, p_attempt jsonb default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_row public.chats;
  v_generation jsonb;
  v_now timestamptz := clock_timestamp();
begin
  if v_owner is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_operation not in ('claim', 'finish', 'select', 'vote') or p_operation is null then
    raise exception 'Invalid operation' using errcode = '22023';
  end if;
  if p_operation in ('claim', 'finish') and (
    jsonb_typeof(p_attempt) is distinct from 'object'
    or coalesce(p_attempt ->> 'requestId', '') !~ '^[0-9A-Fa-f-]{36}$'
    or coalesce(p_attempt ->> 'targetTurnId', '') !~ '^[0-9A-Fa-f-]{36}$'
    or coalesce(p_attempt ->> 'kind', '') not in ('send','retry','regenerate')
  ) then raise exception 'Invalid attempt' using errcode = '22023'; end if;

  if p_operation = 'claim' then
    v_generation := jsonb_build_object(
      'requestId', p_attempt ->> 'requestId', 'targetTurnId', p_attempt ->> 'targetTurnId',
      'kind', p_attempt ->> 'kind', 'expiresAt', v_now + interval '60 seconds'
    );
  end if;
  select * into v_row from public.chats
    where owner_id = v_owner and chat_id = p_chat_id for update;
  if not found then
    if p_operation <> 'claim' or p_revision is not null or p_attempt ->> 'kind' <> 'send' then
      raise exception 'Chat not found' using errcode = 'P0002';
    end if;
    insert into public.chats(owner_id, chat_id, title, document, generation)
      values (v_owner, p_chat_id, p_title, p_document, v_generation)
      on conflict do nothing returning * into v_row;
    if not found then raise exception 'Revision conflict' using errcode = '40001'; end if;
    return to_jsonb(v_row);
  end if;
  if p_revision is distinct from v_row.revision then
    raise exception 'Revision conflict' using errcode = '40001';
  end if;
  if p_operation = 'finish' then
    if v_row.generation is null or v_row.generation ->> 'requestId' is distinct from p_attempt ->> 'requestId'
      or v_row.generation ->> 'targetTurnId' is distinct from p_attempt ->> 'targetTurnId'
      or v_row.generation ->> 'kind' is distinct from p_attempt ->> 'kind'
      or (v_row.generation ->> 'expiresAt')::timestamptz <= v_now then
      raise exception 'Generation attempt conflict' using errcode = '40001';
    end if;
  elsif v_row.generation is not null and (
    p_operation <> 'claim' or (v_row.generation ->> 'expiresAt')::timestamptz > v_now
  ) then raise exception 'Generation is active' using errcode = '40001'; end if;
  update public.chats set document = p_document, generation = v_generation,
    revision = revision + 1,
    updated_at = case
      when p_operation = 'select'
        or (p_operation = 'claim' and p_attempt ->> 'kind' = 'send')
        or (p_operation = 'finish' and p_document -> 'replies' is distinct from v_row.document -> 'replies')
      then v_now else updated_at end
    where owner_id = v_owner and chat_id = p_chat_id returning * into v_row;
  return to_jsonb(v_row);
end;
$$;

create function public.import_chats(p_items jsonb) returns uuid[]
language plpgsql security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_ids uuid[];
begin
  if v_owner is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Invalid import' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 20 or octet_length(p_items::text) > 2100000 then
    raise exception 'Import too large' using errcode = '22023';
  end if;
  -- An append-only batch. All constraints are checked even when an incoming ID already exists.
  insert into public.chats (owner_id, chat_id, title, document)
    select v_owner, (entry ->> 'chat_id')::uuid, entry ->> 'title', entry -> 'document'
    from jsonb_array_elements(p_items) as entry
    on conflict do nothing;
  select coalesce(array_agg(distinct (entry ->> 'chat_id')::uuid), '{}')
    into v_ids from jsonb_array_elements(p_items) as entry;
  return v_ids;
end;
$$;
revoke execute on function public.write_chat(uuid, text, integer, text, jsonb, jsonb) from public, anon;
revoke execute on function public.import_chats(jsonb) from public, anon;
grant execute on function public.write_chat(uuid, text, integer, text, jsonb, jsonb) to authenticated;
grant execute on function public.import_chats(jsonb) to authenticated;
