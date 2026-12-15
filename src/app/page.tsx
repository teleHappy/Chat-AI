import { ChatShell } from '@/features/chat/ChatShell';
import { authenticated } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const session = await authenticated();
  return <ChatShell initialAccount={session?.account ?? null} />;
}
