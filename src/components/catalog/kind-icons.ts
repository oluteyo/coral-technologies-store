import { Cable, Laptop, Monitor, MonitorSmartphone, Package, PcCase, Router, Smartphone, Speaker, Tablet, Tv, type LucideIcon } from "lucide-react";
import type { CategoryKind } from "@/lib/catalog/kinds";

/** A line icon for each kind of product (placeholders and department drawings). */
export const kindIcons: Record<CategoryKind, LucideIcon> = {
  laptop: Laptop,
  phone: Smartphone,
  tablet: Tablet,
  desktop: PcCase,
  aio: MonitorSmartphone,
  monitor: Monitor,
  tv: Tv,
  audio: Speaker,
  accessory: Cable,
  networking: Router,
  other: Package,
};
