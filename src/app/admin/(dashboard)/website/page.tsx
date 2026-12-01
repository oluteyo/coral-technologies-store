import type { Metadata } from "next";
import { Suspense } from "react";
import { PromotionsEditor } from "@/components/admin/promotions-editor";
import { SettingsForm } from "@/components/admin/settings-form";
import { HeroEditor } from "@/components/admin/hero-editor";
import { DepartmentPhotosEditor } from "@/components/admin/department-photos-editor";
import { departments } from "@/config/departments";
import { cloudinaryBaseUrl } from "@/lib/storage/cloudinary";
import { uploadsConfigured } from "@/lib/storage/cloudinary-admin";
import { PageTitle, Panel, Skeleton } from "@/components/admin/ui";
import { requireAdmin } from "@/server/admin/auth";
import {
  getSettingsForAdmin,
  listCategoriesForAdmin,
  listDepartmentMediaForAdmin,
  listProductsForPicker,
  listPromotionsForAdmin,
} from "@/server/admin/queries";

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
  const [settings, promotions, media, categories, pickerProducts] = await Promise.all([
    getSettingsForAdmin(),
    listPromotionsForAdmin(),
    listDepartmentMediaForAdmin(),
    listCategoriesForAdmin(),
    listProductsForPicker(),
  ]);
  const baseUrl = cloudinaryBaseUrl();
  const uploadsReady = uploadsConfigured();
  return (
    <>
      <PageTitle
        title="Website"
        description="Homepage banner, promotions, category photos, contact details and delivery fee. To feature a product on the homepage, tick “Feature on the homepage” on the product."
      />
      <div className="space-y-6">
        <Panel title="Homepage banner">
          {settings ? <HeroEditor hero={settings} baseUrl={baseUrl} uploadsReady={uploadsReady} /> : null}
        </Panel>
        <Panel title="Homepage promotions">
          <PromotionsEditor
            promotions={promotions.rows}
            now={promotions.now}
            categories={categories.map((c) => ({ id: c.id, name: c.name }))}
            products={pickerProducts}
            baseUrl={baseUrl}
            uploadsReady={uploadsReady}
          />
        </Panel>
        <Panel title="Category photos">
          <p className="mb-4 text-sm text-ink-muted">
            Shown on the “Shop by category” tiles on the homepage and at the top of each category page. Without a photo, a tile shows a photo of a
            product from that category.
          </p>
          <DepartmentPhotosEditor
            baseUrl={baseUrl}
            uploadsReady={uploadsReady}
            items={departments.map((d) => {
              const m = media.find((x) => x.slug === d.slug);
              return { slug: d.slug, name: d.name, imagePublicId: m?.imagePublicId ?? null, imageAlt: m?.imageAlt ?? null };
            })}
          />
        </Panel>
        <Panel title="Shop details">
          {settings ? <SettingsForm settings={settings} /> : <p className="text-sm text-brand-red">Shop settings are missing from the database.</p>}
        </Panel>
      </div>
    </>
  );
}
