"use client";

import { createAuthClient } from "better-auth/react";

/** Browser side of customer accounts (register, sign in, sign out). Not the staff sign-in. */
export const customerAuthClient = createAuthClient({ basePath: "/api/account-auth" });
