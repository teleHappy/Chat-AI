import { Send } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

export function Composer({ value, setValue, submit, busy, error }: {
  value: string; setValue: (value: string) => void; submit: () => void; busy: boolean; error?: string;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const field = input.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${Math.min(field.scrollHeight + 2, 128)}px`;
  }, [value]);
  return <form className="composer" onSubmit={event => { event.preventDefault(); if (value.trim() && !busy) submit(); }}>
    <div className="composer-field">
      <label className="sr-only" htmlFor="message">Message</label>
      <textarea ref={input} id="message" placeholder="Ask me anything..." rows={1}
        aria-invalid={!!error} aria-describedby={error ? 'composer-error' : undefined}
        value={value} onChange={event => setValue(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (value.trim() && !busy) submit();
          }
        }} />
      {error && <p className="field-error" id="composer-error" role="alert">{error}</p>}
    </div>
    <button className="primary-button submit-button" aria-label="Submit" disabled={busy || !value.trim()}>
      <Send size={17} aria-hidden="true" /><span>Submit</span>
    </button>
  </form>;
}
