"use client";

import { useCallback, useRef, useState, useTransition } from "react";

type Result = { ok: boolean; message?: string; fieldErrors?: Record<string, string>; data?: unknown };

/**
 * Runs an admin server action with a busy state and a result message.
 * A second click while one is running is ignored.
 */
export function useAction<R extends Result>(action: (input: unknown) => Promise<R>) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<R | null>(null);
  const busy = useRef(false);

  const run = useCallback(
    (input: unknown, onDone?: (r: R) => void) => {
      if (busy.current) return;
      busy.current = true;
      start(async () => {
        try {
          const r = await action(input);
          setResult(r);
          onDone?.(r);
        } catch {
          setResult({ ok: false, message: "Couldn't reach the server. Check your connection and try again." } as R);
        } finally {
          busy.current = false;
        }
      });
    },
    [action],
  );

  return { run, pending, result, clear: () => setResult(null) };
}
