import { z } from 'zod';
import { editSchema } from '@/features/chat/account-protocol';
import { requireAccount } from '@/lib/auth/session';
import { dbError, deleteChat, editChat, publicChat, readRow } from '@/lib/server/account-chats';
import { body, checkOrigin, errorResponse, json } from '@/lib/server/http';

type Parameters = { params: Promise<{ chatId: string }> };
async function chatId(context: Parameters) {
  const parsed = z.uuid().safeParse((await context.params).chatId);
  if (!parsed.success) throw dbError({ code: 'P0002' });
  return parsed.data;
}
export async function GET(_: Request, context: Parameters) {
  try {
    const row = await readRow(await requireAccount(), await chatId(context));
    if (!row) throw dbError({ code: 'P0002' });
    return json({ chat: publicChat(row) });
  } catch (error) { return errorResponse(error); }
}
export async function PATCH(request: Request, context: Parameters) {
  try {
    checkOrigin(request);
    return json({ chat: await editChat(await requireAccount(), await chatId(context), await body(request, editSchema, 4000)) });
  } catch (error) { return errorResponse(error); }
}
export async function DELETE(request: Request, context: Parameters) {
  try {
    checkOrigin(request);
    await deleteChat(await requireAccount(), await chatId(context));
    return json({ deleted: true });
  } catch (error) { return errorResponse(error); }
}
