import { signOut } from '@/lib/auth/operations';
import { checkOrigin, errorResponse, json } from '@/lib/server/http';
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    await signOut();
    return json({ signedOut: true });
  } catch (error) { return errorResponse(error); }
}
