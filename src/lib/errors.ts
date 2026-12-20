export function messageFrom(caught: unknown, fallback: string): string {
  if (!(caught instanceof Error)) return fallback;
  const match = caught.message.match(/Uncaught Error: ([^\n]+)/);
  const raw = match?.[1] ?? caught.message;
  return raw.replace(/\s+at [\s\S]*$/, "").replace(/\s+Called by client$/, "").trim() || fallback;
}
