import { getCustomerAuth } from "@/lib/customer-auth/server";

/** Customer account endpoints (register, sign in, sign out, change password). Rate limited. */
const handle = (request: Request) => getCustomerAuth().handler(request);

export { handle as GET, handle as POST };
