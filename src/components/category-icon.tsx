import {
  Cog,
  Disc,
  Flame,
  Gauge,
  Paintbrush,
  Settings,
  Zap,
  Layers,
  Wrench,
  Factory,
  Car,
  Scissors,
  Crosshair,
  Droplets,
  Cable,
  Package,
  Tractor,
  Container,
  Box,
  Cpu,
  type LucideIcon,
} from "lucide-react";

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  "cnc-machining": Cog,
  "lathe-works": Disc,
  "welding-fabrication": Flame,
  "welding-and-fabrication": Flame,
  "hydraulic-repair": Gauge,
  "powder-coating": Paintbrush,
  "gear-cutting": Settings,
  "motor-rewinding": Zap,
  "sheet-metal": Layers,
  "tool-room": Wrench,
  "foundry-casting": Factory,
  "foundry-and-casting": Factory,
  "auto-components": Car,
  "steel-cutting": Scissors,
  "drilling-milling": Crosshair,
  "drilling-and-milling": Crosshair,
  "bore-well-services": Droplets,
  "electrical-wiring": Cable,
  "electrical-and-wiring": Cable,
  "spare-parts-supply": Package,
  "agricultural-equipment": Tractor,
  "pressure-vessel-tanks": Container,
  "pressure-vessel-and-tanks": Container,
  "3d-printing-prototyping": Box,
  "custom-machine-making": Cpu,
};

export function getCategoryIcon(slugOrName?: string | null): LucideIcon {
  if (!slugOrName) return Factory;
  const key = slugOrName
    .toLowerCase()
    .trim()
    .replace(/[&/]/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  if (CATEGORY_ICON_MAP[key]) return CATEGORY_ICON_MAP[key];

  // Partial keyword match for slightly varying slugs
  if (key.includes("cnc")) return Cog;
  if (key.includes("lathe")) return Disc;
  if (key.includes("weld") || key.includes("fabricat")) return Flame;
  if (key.includes("hydraul")) return Gauge;
  if (key.includes("coat") || key.includes("paint")) return Paintbrush;
  if (key.includes("gear")) return Settings;
  if (key.includes("motor") || key.includes("rewind")) return Zap;
  if (key.includes("sheet")) return Layers;
  if (key.includes("tool")) return Wrench;
  if (key.includes("foundry") || key.includes("cast")) return Factory;
  if (key.includes("auto")) return Car;
  if (key.includes("cut") || key.includes("laser")) return Scissors;
  if (key.includes("drill") || key.includes("mill")) return Crosshair;
  if (key.includes("bore")) return Droplets;
  if (key.includes("electr") || key.includes("wir")) return Cable;
  if (key.includes("spare") || key.includes("part")) return Package;
  if (key.includes("agri")) return Tractor;
  if (key.includes("vessel") || key.includes("tank")) return Container;
  if (key.includes("3d") || key.includes("proto")) return Box;
  if (key.includes("machine")) return Cpu;
  return Factory;
}

export function CategoryIcon({
  slug,
  className = "h-5 w-5",
  strokeWidth = 1.75,
}: {
  slug?: string | null;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = getCategoryIcon(slug);
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
