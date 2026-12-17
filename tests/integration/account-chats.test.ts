import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const alice = '10000000-0000-4000-8000-000000000001';
const bob = '10000000-0000-4000-8000-000000000002';
const id = '10000000-0000-4000-8000-000000000003';
const requestId = '10000000-0000-4000-8000-000000000004';
const doc = {
  schemaVersion: 1, rootTurnId: id,
  turns: { [id]: { id, text: 'Hello', source: 'typed', createdAt: '2026-12-15T12:00:00.000Z',
    versionIds: [], selectedVersionId: null, latestAttempt: null } },
  replies: {},
};
const attempt = { requestId, targetTurnId: id, kind: 'send' };
const db = new PGlite();
async function identity(owner: string) {
  await db.exec('set role authenticated');
  await db.query("select set_config('app.user_id', $1, false)", [owner]);
}
const write = (op: string, revision: number | null, document: object = doc, generation: object | null = null) =>
  db.query('select public.write_chat($1,$2,$3,$4,$5,$6) as row',
    [id, op, revision, 'Hello', JSON.stringify(document), generation ? JSON.stringify(generation) : null]);
describe('Postgres ownership and conditional mutations', () => {
  beforeAll(async () => {
    await db.exec(`create role authenticated; create role anon; create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql
      as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;
      grant usage on schema auth to authenticated, anon;
      insert into auth.users values ('${alice}'), ('${bob}');`);
    await db.exec(await readFile('supabase/migrations/0001_account_chats.sql', 'utf8'));
    await db.exec(await readFile('supabase/migrations/0002_delete_chats.sql', 'utf8'));
  }, 20_000);
  afterAll(() => db.close());
  it('specifies the owner by verified identity and blocks raw writes and other-account access', async () => {
    await identity(alice);
    expect((await write('claim', null, doc, attempt)).rows[0]).toMatchObject({ row: { revision: 1, owner_id: alice } });
    await expect(db.query('update public.chats set revision = 9')).rejects.toThrow(/permission denied/i);
    await identity(bob);
    expect((await db.query('select * from public.chats')).rows).toHaveLength(0);
    await expect(write('finish', 1, doc, attempt)).rejects.toThrow(/not found/i);
  });
  it('checks active attempt, document version and expected revision on every mutation', async () => {
    await identity(alice);
    await expect(write('vote', 1)).rejects.toThrow(/active/i);
    await expect(write('finish', 0, doc, attempt)).rejects.toThrow(/conflict/i);
    await expect(write('finish', 1, doc, { ...attempt, requestId: bob })).rejects.toThrow(/attempt/i);
    await expect(write('finish', 1, { ...doc, schemaVersion: 9 }, attempt)).rejects.toThrow(/document/i);
    expect((await write('finish', 1, doc, attempt)).rows[0]).toMatchObject({ row: { revision: 2, generation: null } });
  });
  it('imports atomically and preserves an existing row on replay', async () => {
    await identity(alice);
    const item = { chat_id: id, title: 'Replacement title', document: doc };
    await expect(db.query('select public.import_chats($1)', [JSON.stringify([item,
      { ...item, chat_id: bob, document: { ...doc, schemaVersion: 9 } }])])).rejects.toThrow(/document/i);
    expect((await db.query('select * from public.chats')).rows).toHaveLength(1);
    const result = await db.query<{ import_chats: string[] }>('select public.import_chats($1)', [JSON.stringify([item])]);
    expect(result.rows[0].import_chats).toEqual([id]);
    expect((await db.query('select title, revision from public.chats')).rows[0]).toEqual({ title: 'Hello', revision: 2 });
  });
  it('deletes only owned chats and prevents generation and import from restoring them', async () => {
    const remove = () => db.query('select public.delete_chat($1)', [id]);
    await identity(bob);
    await expect(remove()).rejects.toThrow(/not found/i);
    await db.exec('set role anon');
    await expect(remove()).rejects.toThrow(/permission denied/i);
    await identity(alice);
    await expect(db.query('delete from public.chats')).rejects.toThrow(/permission denied/i);
    await write('claim', 2, doc, attempt);
    await remove();
    await remove();
    await expect(write('finish', 3, doc, attempt)).rejects.toThrow(/conflict/i);
    await expect(write('vote', 3)).rejects.toThrow(/not found/i);
    await expect(write('claim', null, doc, attempt)).rejects.toThrow(/conflict/i);
    await db.query('select public.import_chats($1)', [JSON.stringify([{ chat_id: id, title: 'Hello', document: doc }])]);
    expect((await db.query('select * from public.chats')).rows).toEqual([]);
    await db.exec('reset role');
    expect((await db.query('select title, document, generation, deleted from public.chats')).rows).toEqual([
      { title: 'Deleted chat', document: null, generation: null, deleted: true },
    ]);
  });
});
