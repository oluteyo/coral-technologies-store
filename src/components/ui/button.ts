/**
 * Button styles shared by <a>, <Link> and <button> so every action on the
 * site looks and behaves the same way.
 */
type Variant = "primary" | "secondary" | "whatsapp" | "ghost-light";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<Variant, string> = {
  primary: "bg-brand-blue text-white hover:bg-brand-blue-hover",
  secondary:
    "border border-line bg-surface text-brand-navy hover:border-brand-blue hover:text-brand-blue",
  whatsapp: "bg-whatsapp text-white hover:bg-whatsapp-hover",
  "ghost-light":
    "border border-white/30 text-white hover:border-white hover:bg-white/10",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-base",
};

export function buttonClasses(
  variant: Variant = "primary",
  size: Size = "md",
  extra = "",
) {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}
