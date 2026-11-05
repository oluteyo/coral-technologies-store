import "server-only";

/** Walks an error and the errors it wraps (driver → Drizzle → app). */
function* messages(error: unknown) {
  for (let e: unknown = error, depth = 0; e && depth < 6; depth++) {
    yield e instanceof Error ? e.message : String(e);
    e = e instanceof Error ? e.cause : undefined;
  }
}

/** Our own database errors look like "coral:<code>:<details>". */
export function coralCode(error: unknown): { kind: string; args: string[] } | null {
  for (const msg of messages(error)) {
    const m = msg.match(/coral:([a-z_]+)((?::[^\s"]*)*)/);
    if (m) return { kind: m[1], args: m[2] ? m[2].slice(1).split(":") : [] };
  }
  return null;
}

/** True if a named constraint or index rejected the change. */
export function violates(error: unknown, constraint: string): boolean {
  for (const msg of messages(error)) if (msg.includes(constraint)) return true;
  return false;
}
