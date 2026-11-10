import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import type { DepartmentSlug } from "@/config/departments";
import type { CategoryKind } from "@/lib/catalog/kinds";
import type { DepartmentSummary } from "@/server/catalog";
import { DeptVisual } from "./dept-visual";

type Promo = {
  title: string;
  text: string;
  cta: string;
  href: string;
  from: DepartmentSlug;
  kind: CategoryKind;
};

/** Editorial campaigns. No prices or discounts here: those only come from real listings. */
const promos: Promo[] = [
  {
    title: "Upgrade your laptop",
    text: "Business machines with the processor generation, RAM and storage listed up front, so you know exactly what you're getting.",
    cta: "Shop laptops",
    href: "/laptops",
    from: "laptops",
    kind: "laptop",
  },
  {
    title: "Discover your next smartphone",
    text: "iPhone, Galaxy, Pixel, Tecno, Infinix and more.",
    cta: "Shop smartphones",
    href: "/smartphones",
    from: "smartphones",
    kind: "phone",
  },
  {
    title: "Build your gaming setup",
    text: "Gaming laptops, fast monitors and the accessories to go with them.",
    cta: "Shop gaming laptops",
    href: "/laptops/gaming",
    from: "monitors",
    kind: "monitor",
  },
  {
    title: "Upgrade your home entertainment",
    text: "Smart TVs and sound bars for the living room.",
    cta: "Shop TVs",
    href: "/tvs",
    from: "tvs",
    kind: "tv",
  },
];

/**
 * Four campaign cards in an uneven layout: a large navy feature, a tall
 * tinted card, and two wide cards below. Pictures are real product photos
 * from each department when available.
 */
export function EditorialPromos({ summaries }: { summaries: DepartmentSummary[] }) {
  const img = (slug: DepartmentSlug) => summaries.find((s) => s.slug === slug)?.image ?? null;
  const [laptop, phone, gaming, home] = promos;

  return (
    <section aria-label="Featured collections" className="pb-12 sm:pb-16">
      <Container className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <Card promo={laptop} image={img(laptop.from)} className="bg-brand-navy-deep text-white lg:col-span-2" large dark />
        <Card promo={phone} image={img(phone.from)} className="bg-tint-red" />
        <Card promo={gaming} image={img("laptops")} className="bg-tint-sky" />
        <Card promo={home} image={img(home.from)} className="bg-tint-lilac lg:col-span-2" wide />
      </Container>
    </section>
  );
}

function Card({
  promo,
  image,
  className,
  large,
  wide,
  dark,
}: {
  promo: Promo;
  image: DepartmentSummary["image"];
  className: string;
  large?: boolean;
  wide?: boolean;
  dark?: boolean;
}) {
  return (
    <Link
      prefetch
      href={promo.href}
      className={`group relative grid overflow-hidden rounded-2xl ${large || wide ? "sm:grid-cols-[1.1fr_1fr]" : ""} ${className}`}
    >
      <div className={`relative z-10 flex flex-col p-6 sm:p-8 ${large ? "lg:p-10" : ""}`}>
        <h2 className={`font-wider font-extrabold text-balance ${large ? "text-3xl sm:text-4xl" : "text-2xl"} ${dark ? "" : "text-brand-navy-deep"}`}>
          {promo.title}
        </h2>
        <p className={`mt-3 max-w-md text-sm leading-relaxed sm:text-base ${dark ? "text-white/75" : "text-ink-muted"}`}>{promo.text}</p>
        <span
          className={`mt-6 inline-flex w-fit items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
            dark ? "bg-white text-brand-navy-deep group-hover:bg-mist" : "bg-brand-navy-deep text-white group-hover:bg-brand-navy"
          }`}
        >
          {promo.cta}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
        </span>
      </div>
      <div className={`relative ${large ? "min-h-48 sm:min-h-72" : "min-h-36 sm:min-h-44"} transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none`}>
        {dark && image ? (
          <div className="absolute inset-x-6 top-0 bottom-6 overflow-hidden rounded-xl bg-white sm:inset-6">
            <DeptVisual image={image} kind={promo.kind} name={promo.title} sizes="(min-width: 1024px) 33vw, 90vw" className="p-6" />
          </div>
        ) : (
          <DeptVisual image={image} kind={promo.kind} name={promo.title} sizes="(min-width: 1024px) 33vw, 90vw" className="p-6" dark={dark} />
        )}
      </div>
    </Link>
  );
}
