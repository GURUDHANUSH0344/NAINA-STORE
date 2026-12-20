import {
  Apple,
  Baby,
  ChefHat,
  Coffee,
  Cookie,
  Croissant,
  Droplets,
  Egg,
  Flame,
  HeartHandshake,
  Milk,
  Package,
  PawPrint,
  Pencil,
  ShoppingBasket,
  Sparkles,
  SprayCan,
  Sun,
  Utensils,
  Wheat,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Apple,
  Wheat,
  Bean: Package,
  Droplets,
  Flame,
  Cookie,
  Croissant,
  Coffee,
  Milk,
  Utensils,
  Sparkles,
  Jar: Package,
  HeartHandshake,
  SprayCan,
  Sun,
  Baby,
  ChefHat,
  Pencil,
  PawPrint,
  Egg,
  ShoppingBasket,
};

export const CATEGORY_ICON_OPTIONS = Object.keys(ICON_MAP);

export function getCategoryIcon(iconName?: string): LucideIcon {
  if (!iconName) return ShoppingBasket;
  return ICON_MAP[iconName] || ShoppingBasket;
}
