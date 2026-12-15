import { requireAccount } from '@/lib/auth/session';
import { dbError } from '@/lib/server/account-chats';
import { body, checkOrigin, errorResponse, HttpError, json } from '@/lib/server/http';
import { importSchema, prepareImport } from '@/lib/server/guest-import';

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const { client } = await requireAccount();
    const input = await body(request, importSchema, 2_000_000);
    let items;
    try { items = prepareImport(input); }
    catch { throw new HttpError(400, 'invalid_import', 'Guest chats could not be saved.'); }
    const { data, error } = await client.rpc('import_chats', { p_items: items });
    if (error) throw dbError(error);
    return json({ chatIds: data });
  } catch (error) { return errorResponse(error); }
}
