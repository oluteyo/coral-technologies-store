/**
 * Button styles shared by <a>, <Link> and <button> so every action on the
 * site looks and behaves the same way.
 */
type Variant = "primary" | "secondary" | "dark" | "light" | "whatsapp" | "ghost-light";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<Variant, string> = {
  primary: "bg-brand-blue text-white hover:bg-brand-blue-hover",
  secondary:
    "border border-line bg-surface text-brand-navy hover:border-brand-blue hover:text-brand-blue",
  dark: "bg-brand-navy-deep text-white hover:bg-brand-navy",
  light: "bg-white text-brand-navy-deep hover:bg-mist",
  whatsapp: "bg-whatsapp text-white hover:bg-whatsapp-hover",
  "ghost-light":
    "border border-white/30 text-white hover:border-white hover:bg-white/10",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

export function buttonClasses(
  variant: Variant = "primary",
  size: Size = "md",
  extra = "",
) {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}
