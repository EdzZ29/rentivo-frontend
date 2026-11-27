import {
  BedDouble,
  Bike,
  Building2,
  Camera,
  Car,
  Dumbbell,
  House,
  Laptop,
  Music,
  Package,
  PartyPopper,
  Sailboat,
  Smartphone,
  Sofa,
  Speaker,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/**
 * Maps the catalog's `iconKey` (CategorySummary.iconKey) to a Lucide icon. The API owns the keys;
 * unknown keys fall back to a generic package icon so new categories never break the page.
 */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  car: Car,
  truck: Truck,
  scooter: Bike,
  home: House,
  bed: BedDouble,
  building: Building2,
  device: Smartphone,
  laptop: Laptop,
  camera: Camera,
  tool: Wrench,
  sofa: Sofa,
  sport: Dumbbell,
  speaker: Speaker,
  party: PartyPopper,
  music: Music,
  boat: Sailboat,
  box: Package,
};

export const FALLBACK_CATEGORY_ICON: LucideIcon = Package;

interface CategoryIconProps {
  iconKey: string;
  className?: string;
}

/** Decorative category icon (the category name is always shown next to it). */
export function CategoryIcon({ iconKey, className }: CategoryIconProps) {
  const Icon = CATEGORY_ICONS[iconKey] ?? FALLBACK_CATEGORY_ICON;
  return <Icon aria-hidden="true" focusable="false" data-icon-key={iconKey} className={className} />;
}
