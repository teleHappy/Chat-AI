import { X } from 'lucide-react';

export function ChatToast({ message, close }: { message: string; close: () => void }) {
  return <aside className="toast"><span role="alert">{message}</span>
    <button className="icon-button" aria-label="Dismiss notification" onClick={close}><X size={17} aria-hidden="true" /></button>
  </aside>;
}
