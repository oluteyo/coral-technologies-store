import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollectionSkeleton } from "@/components/catalog/listing-skeleton";
import { DepartmentView } from "@/components/department/department-view";
import { departments, findDepartment } from "@/config/departments";

export function generateStaticParams() {
  return departments.map((d) => ({ department: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[department]">): Promise<Metadata> {
  const d = findDepartment((await params).department);
  if (!d) return {};
  return { title: d.name, description: d.description, alternates: { canonical: `/${d.slug}` } };
}

/** /laptops, /smartphones, /accessories, /tvs, /monitors, /desktops, /all-in-one, /sound-bars. */
export default function DepartmentPage({ params, searchParams }: PageProps<"/[department]">) {
  // The address is read inside <Suspense>: any other single-word address also
  // reaches this route, and must not block the page while it's checked.
  return (
    <Suspense fallback={<CollectionSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: Pick<PageProps<"/[department]">, "params" | "searchParams">) {
  const d = findDepartment((await params).department);
  if (!d) notFound();
  return <DepartmentView department={d} searchParams={searchParams} />;
}
