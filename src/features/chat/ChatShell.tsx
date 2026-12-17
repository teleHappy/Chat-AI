'use client';

import { LogOut, Menu } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { z } from 'zod';
import { accountChatSchema, type Account, type ChatEdit } from './account-protocol';
import { AccountViews, type AccountView } from './AccountViews';
import { ChatDialog } from './ChatDialog';
import { ChatStatus } from './ChatStatus';
import { ChatToast } from './ChatToast';
import { Composer } from './Composer';
import { appendTurn, clearPending, emptyDocument, finishAttempt, PROMPT_LIMIT, startAttempt, titleFrom, type ChatDocument } from './document';
import { GuestLeaveDialog } from './GuestLeaveDialog';
import { contextThrough, prepareGuestImport, RequestRejected, selectedPath, sendReply, type Chat, type ChatSummary } from './guest-session';
import { NavigationDrawer } from './NavigationDrawer';
import type { Context, ReplyRequest } from './reply-protocol';
import { selectVersion, setVote } from './reply-versions';
import { Brand, Sidebar, type SidebarProps } from './Sidebar';
import { Transcript } from './Transcript';
import { fetchChat, fetchJson, useChatHistory } from './useChatHistory';
import { Welcome } from './Welcome';
import './chat.css';
import './navigation.css';

type Pending = { chatId: string; epoch: number; turnId: string; controller: AbortController };
const importResult = z.object({ chatIds: z.array(z.uuid()) });
const subscribeToHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function ChatShell({ initialAccount }: { initialAccount: Account | null }) {
  const ready = useSyncExternalStore(subscribeToHydration, clientReady, serverReady);
  const [account, setAccount] = useState(initialAccount);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [chats, setChats] = useState<Record<string, Chat>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [streamed, setStreamed] = useState<{ chatId: string; turnId: string; text: string }>();
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [accountView, setAccountView] = useState<AccountView | null>(null);
  const [leave, setLeave] = useState(false);
  const [deletion, setDeletion] = useState<{ chat: ChatSummary; restoreFocus: () => void }>();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [toast, setToast] = useState('');
  const [status, setStatus] = useState('');
  const [formError, setFormError] = useState('');
  const [jump, setJump] = useState(false);
  const [transfer, setTransfer] = useState<{ account: Account; snapshot: ReturnType<typeof prepareGuestImport> }>();
  const [transferring, setTransferring] = useState(false);

  const model = useRef(chats);
  const lifecycle = useRef(0);
  const active = useRef(activeId);
  const request = useRef<Pending | null>(null);
  const load = useRef<AbortController | null>(null);
  const editing = useRef<string | null>(null);
  const deletePending = useRef(false);
  const scroll = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const history = useChatHistory(account?.id);
  const chat = activeId ? chats[activeId] : undefined;
  const exchanges = chat ? selectedPath(chat.document) : [];
  const draftKey = activeId ?? 'new';
  const draft = drafts[draftKey] ?? '';
  const busy = !!streamed;
  const unsaved = (!account && Object.values(chats).some(item => item.document.rootTurnId)) || !!transfer;

  useEffect(() => {
    if (!unsaved) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ''; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  useLayoutEffect(() => {
    if (following.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [activeId, chat, streamed, loading]);

  function publish(next: Record<string, Chat>) { model.current = next; setChats(next); }
  function store(next: Chat) { publish({ ...model.current, [next.id]: next }); }
  function resetRequests() {
    lifecycle.current++;
    request.current?.controller.abort();
    request.current = null;
    load.current?.abort();
    editing.current = null;
    setLoading(false);
    setMutating(false);
    setStreamed(undefined);
    setStatus('');
  }
  function selectView(id: string | null, closeDrawer = true) {
    active.current = id;
    setActiveId(id);
    following.current = true;
    setJump(false);
    setFormError('');
    if (closeDrawer) setDrawer(false);
  }

  function newChat() {
    load.current?.abort();
    setLoading(false);
    selectView(null);
  }

  async function selectChat(id: string) {
    load.current?.abort();
    selectView(id);
    if (!account || request.current?.chatId === id) { setLoading(false); return; }
    const controller = new AbortController();
    load.current = controller;
    setLoading(true);
    setStatus('Loading conversation');
    try {
      const data = await fetchChat(id, controller.signal);
      if (load.current === controller && !controller.signal.aborted) {
        store(data);
        setStatus('Conversation loaded');
      }
    } catch {
      if (!controller.signal.aborted) {
        setToast('Could not load this chat. Please try again.');
        setStatus('Conversation could not be loaded');
      }
    } finally {
      if (load.current === controller && !controller.signal.aborted) setLoading(false);
    }
  }

  function requestDeletion(chat: ChatSummary, trigger: HTMLButtonElement) {
    const sidebar = trigger.closest('.sidebar-content');
    setStatus('');
    setDeleteError('');
    setDeletion({ chat, restoreFocus: () => {
      const target = trigger.isConnected ? trigger
        : sidebar?.querySelector<HTMLButtonElement>('.history-row .history-chip')
          ?? sidebar?.querySelector<HTMLButtonElement>('.new-chat');
      target?.focus();
    } });
  }

  async function confirmDeletion() {
    if (!deletion || deletePending.current) return;
    const { id } = deletion.chat;
    const epoch = lifecycle.current;
    deletePending.current = true;
    setDeleting(true);
    setDeleteError('');
    try {
      if (account) {
        await fetchJson(`/api/chats/${id}`, z.object({ deleted: z.literal(true) }), { method: 'DELETE' });
        if (epoch !== lifecycle.current) return;
        history.remove(id);
      }
      if (active.current === id) {
        load.current?.abort();
        setLoading(false);
        selectView(null, false);
      }
      if (request.current?.chatId === id) {
        request.current.controller.abort();
        request.current = null;
        setStreamed(undefined);
      }
      if (editing.current === id) {
        editing.current = null;
        setMutating(false);
      }
      const remaining = { ...model.current };
      delete remaining[id];
      publish(remaining);
      setDrafts(value => {
        const rest = { ...value };
        delete rest[id];
        return rest;
      });
      setDeletion(undefined);
      setStatus('Chat deleted.');
    } catch {
      if (epoch === lifecycle.current) setDeleteError('Could not delete this chat. Please try again.');
    } finally {
      deletePending.current = false;
      setDeleting(false);
    }
  }

  async function generate(kind: ReplyRequest['kind'], textOrTurn: string, source: 'typed' | 'quickstart' = 'typed') {
    if (request.current || editing.current || loading || transfer || (kind === 'send' && !textOrTurn.trim())) return;
    setFormError('');
    if (kind === 'send' && textOrTurn.length > PROMPT_LIMIT) {
      setFormError(`Shorten the prompt to ${PROMPT_LIMIT.toLocaleString('en-US')} characters or fewer.`);
      return;
    }
    const id = active.current ?? crypto.randomUUID();
    const previous = model.current[id];
    const currentDoc = previous?.document ?? emptyDocument();
    const last = selectedPath(currentDoc).at(-1);
    const turnId = kind === 'send' ? crypto.randomUUID() : textOrTurn;
    const requestId = crypto.randomUUID();
    const now = new Date().toISOString();
    const parentId = last?.reply?.id;
    const oldAttempt = currentDoc.turns[turnId]?.latestAttempt;
    let planned: ChatDocument;
    let context: Context;
    try {
      if (kind === 'send' && last && !last.reply) {
        setFormError('Retry the previous prompt or start a new chat first.');
        return;
      }
      planned = kind === 'send' ? appendTurn(currentDoc, { id: turnId, text: textOrTurn, source, createdAt: now }, parentId) : currentDoc;
      context = contextThrough(planned, turnId);
      planned = startAttempt(planned, turnId, requestId, kind, now);
    } catch {
      setFormError('This conversation is too large or unavailable. Start a new chat and try again.');
      return;
    }
    if (kind === 'retry' && !oldAttempt) return;
    const common = { chatId: id, turnId, requestId, revision: account ? previous?.revision : undefined, context: account ? undefined : context };
    const input: ReplyRequest = kind === 'send' ? { ...common, kind, text: textOrTurn, source, parentId }
      : kind === 'regenerate' ? { ...common, kind }
      : { ...common, kind, failedRequestId: oldAttempt!.requestId };
    const pending: Pending = { chatId: id, epoch: lifecycle.current, turnId, controller: new AbortController() };
    request.current = pending;
    const isCurrent = () => request.current === pending && pending.epoch === lifecycle.current;
    const working = { id, title: previous?.title ?? titleFrom(textOrTurn), document: planned,
      updatedAt: kind === 'send' ? now : previous?.updatedAt ?? now, revision: previous?.revision };
    store(working);
    if (active.current !== id) selectView(id);
    if (kind === 'send') setDrafts(value => ({ ...value, [draftKey]: '', [id]: '' }));
    setStreamed({ chatId: id, turnId, text: '' });
    setStatus('Waiting for a reply');
    let accepted = false;
    let reconcile = false;

    function finish(text: string | null, revision?: number) {
      let document;
      try { document = finishAttempt(planned, turnId, requestId, new Date().toISOString(), text); }
      catch { document = clearPending(planned); text = null; }
      const next = { ...working, revision: revision ?? working.revision, document,
        updatedAt: text ? new Date().toISOString() : working.updatedAt };
      store(next);
      if (account && revision) history.upsert(next);
      setStatus(text ? 'Reply complete' : 'Reply failed');
    }

    try {
      await sendReply(input, pending.controller.signal, event => {
        if (!isCurrent()) return;
        if (event.type === 'accepted') {
          accepted = true;
          if (event.revision) working.revision = event.revision;
        } else if (event.type === 'delta') {
          setStreamed(value => value ? { ...value, text: value.text + event.text } : value);
        } else if (event.type === 'completed') {
          finish(event.text, event.revision);
        } else {
          finish(null);
          reconcile = !!account;
        }
      });
    } catch (error) {
      if (!isCurrent()) return;
      if (account && !accepted && error instanceof RequestRejected) {
        if (previous) store(previous);
        else { const rest = { ...model.current }; delete rest[id]; publish(rest); }
        if (kind === 'send') setDrafts(value => ({ ...value, [id]: textOrTurn }));
        setToast(error.message);
      } else finish(null);
      reconcile = !!account;
    } finally {
      if (isCurrent()) {
        if (reconcile) {
          try {
            const latest = await fetchChat(id, pending.controller.signal);
            if (isCurrent()) { store(latest); history.upsert(latest); }
          } catch { /* Local retry and the history selection remain available. */ }
        }
        if (isCurrent()) { request.current = null; setStreamed(undefined); }
      }
    }
  }

  async function edit(operation: Omit<Extract<ChatEdit, { operation: 'select' }>, 'revision'> |
    Omit<Extract<ChatEdit, { operation: 'vote' }>, 'revision'>) {
    const current = active.current ? model.current[active.current] : undefined;
    if (!current || request.current || editing.current) return;
    if (!account) {
      const document = operation.operation === 'vote' ? setVote(current.document, operation.replyId, operation.vote)
        : selectVersion(current.document, operation.turnId, operation.replyId);
      store({ ...current, document, updatedAt: operation.operation === 'vote' ? current.updatedAt : new Date().toISOString() });
      return;
    }
    const epoch = lifecycle.current;
    editing.current = current.id;
    const isCurrent = () => epoch === lifecycle.current && editing.current === current.id;
    setMutating(true);
    try {
      const result = await fetchJson(`/api/chats/${current.id}`, z.object({ chat: accountChatSchema }), {
        method: 'PATCH', body: JSON.stringify({ ...operation, revision: current.revision }),
      });
      if (isCurrent()) { store(result.chat); history.upsert(result.chat); }
    } catch {
      if (isCurrent()) setToast('Could not update this reply. Reopen the chat and try again.');
    } finally {
      if (isCurrent()) { editing.current = null; setMutating(false); }
    }
  }

  async function moveHistory(value: NonNullable<typeof transfer>) {
    setTransferring(true);
    const epoch = lifecycle.current;
    try {
      // Keep request bodies bounded. The retained snapshot makes every batch safe to replay.
      let batch: typeof value.snapshot = [];
      const acknowledge = async () => {
        const result = await fetchJson('/api/chats/import', importResult, {
          method: 'POST', body: JSON.stringify({ chats: batch }),
        });
        if (!batch.every(item => result.chatIds.includes(item.chatId))) throw new Error('Incomplete chat import');
        batch = [];
      };
      for (const item of value.snapshot) {
        if (epoch !== lifecycle.current) return;
        if (batch.length === 4) await acknowledge();
        if (epoch !== lifecycle.current) return;
        batch.push(item);
      }
      if (batch.length) await acknowledge();
      if (epoch !== lifecycle.current) return;
      setTransfer(undefined);
      publish({});
      setDrafts({});
      history.reload();
      setStatus('Guest chats saved');
    } catch {
      if (epoch === lifecycle.current) setToast('Could not save your guest chats. Please retry.');
    } finally {
      if (epoch === lifecycle.current) setTransferring(false);
    }
  }

  function signedIn(value: Account) {
    resetRequests();
    const saved = prepareGuestImport(Object.values(model.current));
    selectView(null);
    setAccountView(null);
    setAccount(value);
    if (saved.length) {
      const change = { account: value, snapshot: saved };
      setTransfer(change);
      void moveHistory(change);
    } else { publish({}); setDrafts({}); }
  }

  async function signOut() {
    if (transfer) {
      setToast('Save your guest chats before signing out.');
      return;
    }
    try {
      await fetchJson('/api/auth/signout', z.object({ signedOut: z.literal(true) }), { method: 'POST' });
      resetRequests();
      setDeletion(undefined);
      publish({});
      setDrafts({});
      setAccount(null);
      setAccountView(null);
      selectView(null);
    } catch { setToast('Could not sign out. Please try again.'); }
  }

  function clearGuest() {
    resetRequests();
    publish({});
    setDrafts({});
    setLeave(false);
    selectView(null);
    setToast('');
  }

  function openAccount(kind: AccountView) {
    setDrawer(false);
    setLeave(false);
    setAccountView(kind);
  }
  const sidebar: SidebarProps = {
    chats: account ? history.chats : Object.values(chats).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id)),
    activeId, fresh: !activeId, account: account?.email,
    onNew: newChat, onSelect: id => { void selectChat(id); },
    onDelete: requestDeletion,
    onSignIn: () => openAccount('signin'), onSignUp: () => openAccount('signup'),
    onSettings: () => openAccount('settings'), onSignOut: () => { void signOut(); },
    onExit: () => unsaved ? setLeave(true) : clearGuest(),
    onMore: history.cursor ? () => { void history.more(); } : undefined,
  };

  function copy(text: string) {
    void (async () => {
      try { await navigator.clipboard.writeText(text); setStatus('Copied to clipboard'); }
      catch { setToast('Could not copy. Please try again.'); }
    })();
  }

  return <div className="chat-app" inert={!ready}>
    <aside className="desktop-sidebar"><Brand /><Sidebar {...sidebar} /></aside>
    <main className="chat-main">
      <header className="mobile-header">
        <button className="icon-button" aria-label="Open chat navigation" onClick={() => setDrawer(true)}><Menu size={22} aria-hidden="true" /></button>
        <Brand />
        {!account && <button className="icon-button header-end" aria-label="Leave chat" onClick={sidebar.onExit}><LogOut size={18} aria-hidden="true" /></button>}
      </header>
      {!account && <button className="icon-button desktop-exit" title="Leave chat" aria-label="Leave chat" onClick={sidebar.onExit}><LogOut size={19} aria-hidden="true" /></button>}
      <div className="chat-panel">
        {transfer && <div className="transfer-banner">{transferring ? 'Saving guest chats…' : 'Your guest chats are ready to save.'}
          {!transferring && <button disabled={transfer.account.id !== account?.id} className="secondary-button"
            onClick={() => void moveHistory(transfer)}>Retry saving chats</button>}</div>}
        {history.error && <div className="transfer-banner"><span role="alert">{history.error}</span>
          <button className="secondary-button" onClick={history.reload}>Retry loading chats</button></div>}
        <Transcript scrollRef={scroll} exchanges={exchanges}
          readLoading={loading} pending={streamed?.chatId === activeId ? streamed : undefined}
          retry={turn => { void generate('retry', turn); }}
          busy={busy || mutating || !!transfer}
          onScroll={() => {
            const view = scroll.current;
            if (!view) return;
            following.current = view.scrollHeight - view.clientHeight - view.scrollTop < 28;
            setJump(!following.current && exchanges.length > 0);
          }}
          jump={jump} onJump={() => {
            following.current = true;
            const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
            scroll.current?.scrollTo({ top: scroll.current.scrollHeight, behavior });
            setJump(false);
          }}
          actions={{ copy, vote: (replyId, vote) => { void edit({ operation: 'vote', replyId, vote }); },
            select: (turnId, replyId) => { void edit({ operation: 'select', turnId, replyId }); },
            regenerate: turn => { void generate('regenerate', turn); } }}>
          <Welcome submit={prompt => { void generate('send', prompt, 'quickstart'); }} disabled={busy || !!transfer} />
        </Transcript>
        <Composer value={draft} busy={busy || loading || mutating || !!transfer}
          setValue={value => { setFormError(''); setDrafts(drafts => ({ ...drafts, [draftKey]: value })); }}
          submit={() => { void generate('send', draft); }} error={formError} />
        <footer className="attribution" data-gfe-screenshot-exclude="true">
          A challenge by <a href="https://www.greatfrontend.com/projects" target="_blank" rel="noopener noreferrer">GreatFrontEnd Projects</a>.
        </footer>
      </div>
    </main>
    {!drawer && <ChatStatus message={status} />}
    {drawer && <NavigationDrawer {...sidebar} status={status} close={() => setDrawer(false)} />}
    {deletion && <ChatDialog title="Delete chat?" className="delete-chat-dialog" closeDisabled={deleting}
      restoreFocus={deletion.restoreFocus} onClose={() => setDeletion(undefined)}>
      <p><strong>{deletion.chat.title}</strong> will be permanently deleted.</p>
      <div className="dialog-actions">
        <button className="secondary-button" disabled={deleting} onClick={() => setDeletion(undefined)}>Cancel</button>
        <button className="primary-button delete-confirm" aria-disabled={deleting}
          onClick={() => void confirmDeletion()}>{deleting ? 'Deleting…' : 'Delete chat'}</button>
      </div>
      {deleteError && <ChatToast message={deleteError} close={() => setDeleteError('')} />}
    </ChatDialog>}
    {leave && <GuestLeaveDialog close={() => setLeave(false)} leave={clearGuest} signIn={sidebar.onSignIn} signUp={sidebar.onSignUp} />}
    {accountView && <AccountViews key={accountView} kind={accountView} account={account} close={() => setAccountView(null)}
      signedIn={signedIn} signOut={() => void signOut()} switchTo={setAccountView} />}
    {toast && <ChatToast message={toast} close={() => setToast('')} />}
  </div>;
}
