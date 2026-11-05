"use client";

import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Browser side of Better Auth: sign in, sign out, set password. */
export const authClient = createAuthClient({
  plugins: [adminClient()],
});
