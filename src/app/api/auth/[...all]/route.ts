import { getAuth } from "@/lib/auth/server";

/**
 * Better Auth's endpoints (sign in, sign out, set password, staff
 * management). Login attempts here are rate limited.
 */
const handle = (request: Request) => getAuth().handler(request);

export { handle as GET, handle as POST };
