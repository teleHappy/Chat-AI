import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { accountChatSchema, historyPageSchema } from './account-protocol';
import { safeErrorSchema } from './reply-protocol';
import type { Chat, ChatSummary } from './guest-session';

export async function fetchJson<T>(url: string, schema: z.ZodType<T>, init?: RequestInit) {
  const response = await fetch(url, {
    ...init, headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
    cache: 'no-store',
  });
  const raw: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = safeErrorSchema.partial().safeParse(raw);
    throw new Error(parsed.success ? parsed.data.message || 'Please try again.' : 'Please try again.');
  }
  return schema.parse(raw);
}

export function fetchChat(id: string, signal?: AbortSignal) {
  return fetchJson(`/api/chats/${id}`, z.object({ chat: accountChatSchema }), { signal }).then(data => data.chat);
}

export function useChatHistory(accountId: string | undefined) {
  const [state, setState] = useState<{ owner: string; chats: ChatSummary[]; cursor: string | null }>();
  const [error, setError] = useState<{ owner: string; message: string }>();
  const [epoch, setEpoch] = useState(0);
  const listRequest = useRef<AbortController | null>(null);
  const loadingMore = useRef<AbortController | null>(null);
  const removed = useRef(new Set<string>());
  useEffect(() => {
    if (!accountId) return;
    const controller = new AbortController();
    listRequest.current = controller;
    void fetchJson('/api/chats', historyPageSchema, { signal: controller.signal }).then(page => {
      if (!controller.signal.aborted) {
        const chats = page.chats.filter(chat => !removed.current.has(`${accountId}:${chat.id}`));
        setState({ owner: accountId, ...page, chats });
        setError(undefined);
      }
    }).catch(() => {
      if (!controller.signal.aborted) setError({ owner: accountId, message: 'Could not load saved chats. Please try again.' });
    });
    return () => { controller.abort(); loadingMore.current?.abort(); };
  }, [accountId, epoch]);
  const list = state?.owner === accountId ? state : undefined;
  function upsert(chat: Chat) {
    if (!accountId || removed.current.has(`${accountId}:${chat.id}`)) return;
    setState(current => {
      const existing = current?.owner === accountId ? current.chats : [];
      const chats = [{ id: chat.id, title: chat.title, updatedAt: chat.updatedAt }, ...existing.filter(row => row.id !== chat.id)]
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt) || right.id.localeCompare(left.id));
      return { owner: accountId, chats, cursor: current?.owner === accountId ? current.cursor : null };
    });
  }
  function remove(id: string) {
    if (!accountId) return;
    removed.current.add(`${accountId}:${id}`);
    setState(current => current?.owner === accountId
      ? { ...current, chats: current.chats.filter(chat => chat.id !== id) }
      : current);
  }
  async function more() {
    if (!list?.cursor || !accountId || loadingMore.current) return;
    const controller = new AbortController();
    loadingMore.current = controller;
    try {
      const page = await fetchJson(`/api/chats?cursor=${encodeURIComponent(list.cursor)}`, historyPageSchema, { signal: controller.signal });
      if (!controller.signal.aborted) {
        const chats = page.chats.filter(chat => !removed.current.has(`${accountId}:${chat.id}`));
        setState(current => {
          if (current?.owner !== accountId) return current;
          const known = new Set(current.chats.map(chat => chat.id));
          return { owner: accountId, chats: [...current.chats, ...chats.filter(chat => !known.has(chat.id))], cursor: page.cursor };
        });
      }
    } catch {
      if (!controller.signal.aborted) setError({ owner: accountId, message: 'Could not load more chats.' });
    } finally {
      if (loadingMore.current === controller) loadingMore.current = null;
    }
  }
  return { chats: list?.chats ?? [], cursor: list?.cursor, more, upsert, remove,
    error: error?.owner === accountId ? error?.message : undefined, reload: () => setEpoch(value => value + 1) };
}
