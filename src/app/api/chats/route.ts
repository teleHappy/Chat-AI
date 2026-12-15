import { requireAccount } from '@/lib/auth/session';
import { listHistory } from '@/lib/server/account-chats';
import { errorResponse, json } from '@/lib/server/http';

export async function GET(request: Request) {
  try { return json(await listHistory(await requireAccount(), new URL(request.url).searchParams.get('cursor'))); }
  catch (error) { return errorResponse(error); }
}
