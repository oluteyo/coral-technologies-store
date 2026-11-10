import type { ReactNode } from "react";

/** Readable long-form text (policies, about page) with a ~70 character measure. */
export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-[68ch] text-ink-muted leading-relaxed [&_a]:font-medium [&_a]:text-brand-blue [&_a]:underline [&_h2]:mt-10 [&_h2]:font-wide [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-brand-navy [&_h2:first-child]:mt-0 [&_li]:mt-1.5 [&_p]:mt-4 [&_strong]:text-ink [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-5">
      {children}
    </div>
  );
}
