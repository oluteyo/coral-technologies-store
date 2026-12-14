import Image from "next/image";
import Link from "next/link";

/**
 * Horizontal lockup for the header: the round Coral badge plus a typeset
 * wordmark. The full badge is too detailed to read at header size, so the
 * name is set in type beside it.
 */
export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  // "light" is for a dark/coloured bar (the burgundy-orange header, the navy
  // footer): both lines go white so the wordmark reads on any brand colour,
  // instead of relying on brand-red, which would blend into an orange header.
  const main = tone === "light" ? "text-white" : "text-brand-red";
  const sub = tone === "light" ? "text-white/85" : "text-brand-blue";
  return (
    <Link prefetch
      href="/"
      className="flex shrink-0 items-center gap-2.5 rounded-md"
      aria-label="Coral Technologies home"
    >
      <Image
        src="/brand/coral-logo-512.webp"
        alt=""
        width={44}
        height={44}
        priority
        className="size-10 rounded-full bg-white sm:size-11"
      />
      <span className="flex flex-col leading-none">
        <span className={`font-logo text-lg font-extrabold sm:text-xl ${main}`}>
          CORAL
        </span>
        <span
          className={`font-logo text-[0.68rem] font-bold tracking-[0.08em] sm:text-xs ${sub}`}
        >
          TECHNOLOGIES
        </span>
      </span>
    </Link>
  );
}
