import "server-only";

/** Walks an error and the errors it wraps (driver → Drizzle → app). */
function* messages(error: unknown) {
  for (let e: unknown = error, depth = 0; e && depth < 6; depth++) {
    yield e instanceof Error ? e.message : String(e);
    e = e instanceof Error ? e.cause : undefined;
  }
}

/**
 * Our own database errors look like "coral:<code>[:<detail>...]".
 * Free text (a product name) is always the last detail and may contain spaces
 * or colons, so callers that expect one re-join the tail with `rest(args, i)`.
 * The innermost error (the database's own message) is checked first, so text
 * echoed in a wrapper's "Failed query … params" can't be mistaken for it.
 */
export function coralCode(error: unknown): { kind: string; args: string[] } | null {
  for (const msg of [...messages(error)].reverse()) {
    const m = msg.match(/(?:^|\s)coral:([a-z_]+)(?::([^\n]*))?/);
    if (m) return { kind: m[1], args: m[2] !== undefined ? m[2].split(":") : [] };
  }
  return null;
}

/** Re-joins details from position `from` onward (for free text that had colons). */
export function rest(args: string[], from: number): string {
  return args.slice(from).join(":");
}

/** True if a named constraint or index rejected the change. */
export function violates(error: unknown, constraint: string): boolean {
  for (const msg of messages(error)) if (msg.includes(constraint)) return true;
  return false;
}
