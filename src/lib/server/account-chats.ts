import 'server-only';
import { z } from 'zod';
import { operationSchema } from '@/features/chat/attempt';
import { accountChatSchema, summarySchema, type ChatEdit } from '@/features/chat/account-protocol';
import { chatDocumentSchema, type ChatDocument } from '@/features/chat/document';
import { selectVersion, setVote } from '@/features/chat/reply-versions';
import type { SignedIn } from '@/lib/auth/session';
import type { Json } from './database.types';
import { HttpError } from './http';

const rowSchema = z.object({
  chat_id: z.uuid(), title: z.string(), updated_at: z.string(), revision: z.number().int().positive(),
  document: chatDocumentSchema,
  generation: z.object({ requestId: z.uuid(), targetTurnId: z.uuid(), kind: operationSchema, expiresAt: z.string() }).nullable(),
});
const cursorSchema = z.object({ id: z.uuid(), updatedAt: z.iso.datetime() });
const PAGE_SIZE = 40;
type AttemptRef = Omit<NonNullable<z.infer<typeof rowSchema>['generation']>, 'expiresAt'>;

export function dbError(error: { code: string }) {
  if (error.code === 'P0002') return new HttpError(404, 'not_found', 'Chat not found.');
  if (error.code === '40001' || error.code === '23505') return new HttpError(409, 'conflict', 'Chat changed. Reload and try again.');
  if (error.code === '23514' || error.code === '22023') return new HttpError(400, 'invalid_chat', 'The conversation could not be saved.');
  return new HttpError(503, 'database_unavailable', 'Saved chats are unavailable.');
}

export function publicChat(raw: unknown) {
  const row = rowSchema.parse(raw);
  return accountChatSchema.parse({
    id: row.chat_id, title: row.title, updatedAt: new Date(row.updated_at).toISOString(),
    revision: row.revision, document: row.document,
  });
}

export async function readRow(session: SignedIn, id: string) {
  const { data, error } = await session.client.from('chats')
    .select('chat_id,title,updated_at,revision,document,generation').eq('owner_id', session.account.id).eq('chat_id', id).maybeSingle();
  if (error) throw dbError(error);
  return data ? rowSchema.parse(data) : null;
}

export async function deleteChat(session: SignedIn, id: string) {
  const { error } = await session.client.rpc('delete_chat', { p_chat_id: id });
  if (error) throw dbError(error);
}

export async function listHistory(session: SignedIn, encoded: string | null) {
  let query = session.client.from('chats').select('chat_id,title,updated_at')
    .eq('owner_id', session.account.id).order('updated_at', { ascending: false }).order('chat_id', { ascending: false }).limit(PAGE_SIZE + 1);
  if (encoded) {
    let cursor: z.infer<typeof cursorSchema>;
    try {
      if (encoded.length > 512) throw new Error('Oversized cursor');
      cursor = cursorSchema.parse(JSON.parse(Buffer.from(encoded, 'base64url').toString()));
    } catch { throw new HttpError(400, 'bad_cursor', 'Invalid history cursor.'); }
    query = query.or(`updated_at.lt.${cursor.updatedAt},and(updated_at.eq.${cursor.updatedAt},chat_id.lt.${cursor.id})`);
  }
  const { data, error } = await query;
  if (error) throw dbError(error);
  const page = data.slice(0, PAGE_SIZE);
  const chats = page.map(row => summarySchema.parse({ id: row.chat_id, title: row.title, updatedAt: new Date(row.updated_at).toISOString() }));
  // Keep database timestamp precision in the cursor for equal-time tie breaks.
  const last = page.at(-1);
  const position = last ? { id: last.chat_id, updatedAt: last.updated_at.replace(/\+00(?::00)?$/u, 'Z') } : null;
  return { chats, cursor: data.length > PAGE_SIZE && position ? Buffer.from(JSON.stringify(position)).toString('base64url') : null };
}

export async function writeChat(session: SignedIn, id: string, operation: 'claim' | 'finish' | 'select' | 'vote',
  revision: number | null, title: string, document: ChatDocument, attempt?: AttemptRef) {
  const json: Json = chatDocumentSchema.parse(document);
  const { data, error } = await session.client.rpc('write_chat', {
    p_chat_id: id, p_operation: operation, p_revision: revision, p_title: title, p_document: json, p_attempt: attempt ?? null,
  });
  if (error) throw dbError(error);
  return rowSchema.parse(data);
}

export async function editChat(session: SignedIn, id: string, input: ChatEdit) {
  const row = await readRow(session, id);
  if (!row) throw dbError({ code: 'P0002' });
  if (input.revision !== row.revision) throw dbError({ code: '40001' });
  let document: ChatDocument;
  try {
    document = input.operation === 'select' ? selectVersion(row.document, input.turnId, input.replyId)
      : setVote(row.document, input.replyId, input.vote);
  } catch { throw new HttpError(400, 'invalid_edit', 'This reply is unavailable.'); }
  return publicChat(await writeChat(session, id, input.operation, row.revision, row.title, document));
}
