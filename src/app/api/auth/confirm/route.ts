import { confirmation, confirm } from '@/lib/auth/operations';
import { body, checkOrigin, errorResponse, json } from '@/lib/server/http';
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    return json({ account: await confirm(await body(request, confirmation, 5000)) });
  } catch (error) { return errorResponse(error); }
}
