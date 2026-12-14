import Link from "next/link";
import { kindIcons } from "@/components/catalog/kind-icons";
import { departmentHref, departments } from "@/config/departments";
import { Container } from "@/components/ui/container";

/**
 * The eight departments as circular icon shortcuts, directly under the hero
 * banner — the Intech reference's "category shortcuts" row. A simple icon in
 * a solid orange circle, not a product photo, so it reads at a glance; all
 * eight fit on one row on desktop, and it scrolls sideways on phones.
 */
export function CategoryShortcuts() {
  return (
    <section aria-label="Shop by category" className="pt-8 sm:pt-10">
      <Container>
        <ul className="rail -mx-4 auto-cols-[5.5rem] gap-5 px-4 sm:mx-0 sm:grid-flow-row sm:grid-cols-4 sm:gap-y-7 sm:overflow-visible sm:px-0 lg:grid-cols-8">
          {departments.map((d) => {
            const Icon = kindIcons[d.kinds[0]];
            return (
              <li key={d.slug}>
                <Link prefetch href={departmentHref(d.slug)} className="group flex flex-col items-center gap-2 text-center">
                  <span className="flex size-16 items-center justify-center rounded-full bg-[#f26a1f] text-white shadow-[0_6px_16px_-6px_rgb(242_106_31/0.55)] transition-transform group-hover:scale-[1.06] group-hover:bg-[#d9480f] sm:size-[4.5rem]">
                    <Icon className="size-7 sm:size-8" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-ink sm:text-sm">{d.short}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
