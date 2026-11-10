import "server-only";

import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCustomerAuth } from "@/lib/customer-auth/server";

/**
 * Who the signed-in customer is, if anyone. The only place that reads the
 * customer session; pages and actions call these helpers.
 */
export type Customer = { id: string; name: string; email: string; phone: string | null };

export async function getCustomer(): Promise<Customer | null> {
  await connection();
  const session = await getCustomerAuth()
    .api.getSession({ headers: await headers() })
    .catch(() => null);
  const u = session?.user;
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email, phone: u.phone ?? null };
}

/** For account pages: signed-out visitors go to the sign-in page, then come back. */
export async function requireCustomer(next: string): Promise<Customer> {
  const c = await getCustomer();
  if (!c) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return c;
}
