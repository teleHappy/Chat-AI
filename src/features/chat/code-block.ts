export function codeBody(raw: string, fallback: string) {
  const match = raw.match(/^ {0,3}(`{3,}|~{3,})[^\r\n]*(?:\r\n|\n|\r)/u);
  if (!match) return fallback;
  const body = raw.slice(match[0].length);
  const marker = match[1];
  const close = new RegExp(`(?:^|(?<=[\\r\\n])) {0,3}${marker[0]}{${marker.length},}[ \\t]*$`, 'u');
  const index = body.search(close);
  return index < 0 ? body : body.slice(0, index);
}
