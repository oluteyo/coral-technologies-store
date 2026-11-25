import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollectionSkeleton } from "@/components/catalog/listing-skeleton";
import { DepartmentView } from "@/components/department/department-view";
import { departments, findDepartment } from "@/config/departments";

export function generateStaticParams() {
  return departments.flatMap((d) => d.subcategories.map((s) => ({ department: d.slug, sub: s.slug })));
}

function find(department: string, sub: string) {
  const d = findDepartment(department);
  const s = d?.subcategories.find((x) => x.slug === sub);
  return d && s ? { d, s } : null;
}

export async function generateMetadata({ params }: PageProps<"/[department]/[sub]">): Promise<Metadata> {
  const { department, sub } = await params;
  const found = find(department, sub);
  if (!found) return {};
  return {
    title: found.s.name,
    description: `${found.s.name} at Coral Technologies: ${found.s.blurb.toLowerCase()}. ${found.d.description}`,
    alternates: { canonical: `/${found.d.slug}/${found.s.slug}` },
  };
}

/** A section of a department, e.g. /laptops/macbooks or /smartphones/iphone. */
export default function SubcategoryPage({ params, searchParams }: PageProps<"/[department]/[sub]">) {
  return (
    <Suspense fallback={<CollectionSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/[department]/[sub]">, "params" | "searchParams">) {
  const { department, sub } = await params;
  const found = find(department, sub);
  if (!found) notFound();
  return <DepartmentView department={found.d} sub={found.s} searchParams={searchParams} />;
}
