import { CircleUserRound, MessageSquare, Plus, Sparkles } from 'lucide-react';
import type { ChatSummary } from './guest-session';

export type SidebarProps = {
  chats: ChatSummary[]; activeId: string | null; fresh: boolean; account?: string;
  onNew: () => void; onSelect: (id: string) => void; onSignIn: () => void;
  onSignUp: () => void; onSettings: () => void; onSignOut: () => void; onExit: () => void; onMore?: () => void;
};
export function Brand() {
  return <span className="brand"><span className="brand-icon"><Sparkles size={19} aria-hidden="true" /></span> Chat AI</span>;
}
export function Sidebar(props: SidebarProps) {
  return <div className="sidebar-content">
    <nav className="history-nav" aria-label="Chat history">
      {props.fresh && <button className="history-chip selected" aria-current="true" onClick={props.onNew}><MessageSquare size={16} aria-hidden="true" /><span>Ongoing prompt</span></button>}
      {props.chats.length > 0 && <div className="history-label">Past</div>}
      {props.chats.map(chat => <button key={chat.id} title={chat.title}
        className={`history-chip ${chat.id === props.activeId ? 'selected' : ''}`}
        aria-current={chat.id === props.activeId ? 'true' : undefined}
        onClick={() => props.onSelect(chat.id)}><MessageSquare size={16} aria-hidden="true" /><span>{chat.title}</span></button>)}
      {props.onMore && <button className="plain-button" onClick={props.onMore}>More chats</button>}
    </nav>
    <div className="sidebar-bottom">
      {props.account ? <details className="account-menu"><summary><CircleUserRound size={19} aria-hidden="true" /><span>{props.account}</span></summary>
        <button className="plain-button" onClick={props.onSettings}>Settings</button>
        <button className="plain-button" onClick={props.onSignOut}>Sign out</button>
      </details> : <div className="guest-card">
        <strong>Let’s create an account</strong><p>Sign in to save your chat history.</p>
        <button className="secondary-button" onClick={props.onSignIn}>Sign in</button>
        <button className="primary-button" onClick={props.onSignUp}>Create account</button>
      </div>}
      <button className="primary-button new-chat" onClick={props.onNew}><Plus size={17} aria-hidden="true" /> Start new chat</button>
    </div>
  </div>;
}
