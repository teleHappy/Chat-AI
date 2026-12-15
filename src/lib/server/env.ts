import 'server-only';

export function responseMode() {
  const configured = process.env.CHAT_RESPONSE_MODE ?? 'openai';
  if (configured === 'openai') return configured;
  if (configured === 'fixture' &&
      (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') &&
      !process.env.CHAT_APP_ORIGIN && !process.env.VERCEL_ENV &&
      !process.env.NETLIFY && !process.env.RENDER) return configured;
  throw new Error('Invalid or unsupported CHAT_RESPONSE_MODE');
}
