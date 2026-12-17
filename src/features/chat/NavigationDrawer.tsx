import { ChatDialog } from './ChatDialog';
import { ChatStatus } from './ChatStatus';
import { Sidebar, type SidebarProps } from './Sidebar';

export function NavigationDrawer({ close, status, ...props }: SidebarProps & { close: () => void; status: string }) {
  return <ChatDialog title="Chat navigation" onClose={close} className="navigation-drawer">
    <Sidebar {...props} />
    <ChatStatus message={status} />
  </ChatDialog>;
}
