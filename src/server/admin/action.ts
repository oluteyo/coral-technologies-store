import "server-only";

import { z } from "zod";
import type { Permission } from "@/lib/auth/permissions";
import { authorize, NotAllowedError, type AdminUser } from "./auth";

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

/** A friendly message to show staff; thrown from inside an action. */
export class ActionError extends Error {}

/**
 * Wraps every admin server action:
 * 1. checks the signed-in user has `permission` (server actions are public
 *    endpoints, so this can never be skipped),
 * 2. validates the input with Zod,
 * 3. turns failures into a message for the screen without leaking details.
 */
export async function adminAction<S extends z.ZodType, T = undefined>(
  permission: Permission,
  schema: S,
  input: unknown,
  run: (data: z.output<S>, user: AdminUser) => Promise<ActionResult<T> | void>,
): Promise<ActionResult<T>> {
  let user: AdminUser;
  try {
    user = await authorize(permission);
  } catch (e) {
    if (e instanceof NotAllowedError) return { ok: false, message: "You don't have permission to do that. Sign in again or ask the owner." };
    throw e;
  }

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, message: "Please check the highlighted fields.", fieldErrors };
  }

  try {
    return (await run(parsed.data, user)) ?? { ok: true };
  } catch (e) {
    if (e instanceof ActionError) return { ok: false, message: e.message };
    // Next.js uses thrown errors for redirects; let those through.
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_")) throw e;
    console.error("[admin action] failed", e instanceof Error ? e.name : typeof e);
    return { ok: false, message: "Something went wrong saving that. Try again, and contact support if it keeps happening." };
  }
}

/** Optional text from a form: trimmed, empty becomes null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer`)
    .transform((v) => (v === "" ? null : v));
