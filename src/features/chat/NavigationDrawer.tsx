import { ChatDialog } from './ChatDialog';
import { Sidebar, type SidebarProps } from './Sidebar';

export function NavigationDrawer({ close, ...props }: SidebarProps & { close: () => void }) {
  return <ChatDialog title="Chat navigation" onClose={close} className="navigation-drawer"><Sidebar {...props} /></ChatDialog>;
}
