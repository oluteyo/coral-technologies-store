import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffManager } from "@/components/admin/staff-manager";
import { PageTitle, Skeleton } from "@/components/admin/ui";
import { requireAdmin } from "@/server/admin/auth";
import { listStaff } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Staff" };

export default function StaffPage() {
  return (
    <Suspense fallback={<Skeleton rows={4} />}>
      <Staff />
    </Suspense>
  );
}

async function Staff() {
  const me = await requireAdmin("staff:manage");
  const members = await listStaff();
  return (
    <>
      <PageTitle
        title="Staff"
        description="Who can sign in to this dashboard. Staff handle orders, payments and stock; owners can also change products, prices, website settings and staff."
      />
      <StaffManager members={members} meId={me.id} />
    </>
  );
}
