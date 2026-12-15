import { signupCredentials, signUp } from '@/lib/auth/operations';
import { body, checkOrigin, errorResponse, json } from '@/lib/server/http';
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    return json(await signUp(await body(request, signupCredentials, 5000)));
  } catch (error) { return errorResponse(error); }
}
