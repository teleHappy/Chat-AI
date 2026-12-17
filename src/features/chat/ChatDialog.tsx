import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function ChatDialog({ title, onClose, children, className = '', closeDisabled, restoreFocus }: {
  title: string; onClose: () => void; children: ReactNode; className?: string;
  closeDisabled?: boolean; restoreFocus?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (restoreFocus) restoreFocus();
      else if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [restoreFocus]);
  return <dialog ref={dialog} className={`chat-dialog ${className}`} aria-label={title}
    onCancel={event => { event.preventDefault(); if (!closeDisabled) onClose(); }}>
    <div className="dialog-heading"><h2>{title}</h2>
      <button type="button" className="icon-button" aria-label="Close" title="Close" disabled={closeDisabled}
        onClick={onClose}><X size={20} aria-hidden="true" /></button></div>
    {children}
  </dialog>;
}
