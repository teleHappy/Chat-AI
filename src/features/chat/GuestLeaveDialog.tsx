import { ChatDialog } from './ChatDialog';

export function GuestLeaveDialog({ close, leave, signIn, signUp }: {
  close: () => void; leave: () => void; signIn: () => void; signUp: () => void;
}) {
  return <ChatDialog title="Save your chat history?" onClose={close}>
    <p>Your chat history will be lost. Sign in or create an account to keep your data.</p>
    <div className="dialog-actions">
      <button className="secondary-button" onClick={signUp}>Create account</button>
      <button className="primary-button" onClick={signIn}>Sign in</button>
      <button className="plain-button" onClick={leave}>Leave anyway</button>
    </div>
  </ChatDialog>;
}
