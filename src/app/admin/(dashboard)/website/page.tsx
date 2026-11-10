import type { Metadata } from "next";
import { Suspense } from "react";
import { PromotionsEditor } from "@/components/admin/promotions-editor";
import { SettingsForm } from "@/components/admin/settings-form";
import { HeroEditor } from "@/components/admin/hero-editor";
import { cloudinaryBaseUrl } from "@/lib/storage/cloudinary";
import { uploadsConfigured } from "@/lib/storage/cloudinary-admin";
import { PageTitle, Panel, Skeleton } from "@/components/admin/ui";
import { requireAdmin } from "@/server/admin/auth";
import { getSettingsForAdmin, listPromotionsForAdmin } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Website" };

export default function WebsitePage() {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <Website />
    </Suspense>
  );
}

async function Website() {
  await requireAdmin("settings:write");
  const [settings, promotions] = await Promise.all([getSettingsForAdmin(), listPromotionsForAdmin()]);
  return (
    <>
      <PageTitle
        title="Website"
        description="Homepage banner, contact details, delivery fee and homepage promotions. To feature a product on the homepage, tick “Feature on the homepage” on the product."
      />
      <div className="space-y-6">
        <Panel title="Homepage banner">
          {settings ? <HeroEditor hero={settings} baseUrl={cloudinaryBaseUrl()} uploadsReady={uploadsConfigured()} /> : null}
        </Panel>
        <Panel title="Homepage promotions">
          <PromotionsEditor promotions={promotions.rows} now={promotions.now} />
        </Panel>
        <Panel title="Shop details">
          {settings ? <SettingsForm settings={settings} /> : <p className="text-sm text-brand-red">Shop settings are missing from the database.</p>}
        </Panel>
      </div>
    </>
  );
}
