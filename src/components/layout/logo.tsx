import Image from "next/image";
import Link from "next/link";

/** Compact, high-legibility lockup that leaves room for search and actions. */
export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const sub = tone === "light" ? "text-white/85" : "text-ink-muted";
  return (
    <Link prefetch href="/" className="flex shrink-0 items-center gap-2 rounded-xl" aria-label="Coral Technologies home">
      <Image src="/brand/coral-logo-512.webp" alt="" width={32} height={32} priority className="size-7 rounded-full bg-white sm:size-8" />
      <span className="flex flex-col leading-[0.9]">
        <span className="font-logo text-[0.95rem] font-extrabold text-ink sm:text-base">Coral</span>
        <span className={`font-logo mt-0.5 text-[0.52rem] font-bold tracking-[0.12em] sm:text-[0.58rem] ${sub}`}>TECHNOLOGIES</span>
      </span>
    </Link>
  );
}
