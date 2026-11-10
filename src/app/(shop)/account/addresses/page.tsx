import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountShell, AccountSkeleton } from "@/components/account/account-shell";
import { AddressManager } from "@/components/account/address-manager";
import { requireCustomer } from "@/server/customer-auth";
import { listAddresses } from "@/server/customer-data";

export const metadata: Metadata = { title: "Saved addresses", robots: { index: false } };

export default function AddressesPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <Addresses />
    </Suspense>
  );
}

async function Addresses() {
  const c = await requireCustomer("/account/addresses");
  const addresses = await listAddresses(c.id);
  return (
    <AccountShell title="Saved addresses" active="/account/addresses" name={c.name}>
      <AddressManager addresses={addresses} />
    </AccountShell>
  );
}
