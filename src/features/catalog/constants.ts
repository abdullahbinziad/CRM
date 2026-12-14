import type { LucideIcon } from "lucide-react";
import { Code, Megaphone, Package, ShieldCheck, Sparkles } from "lucide-react";
import type { ProductType } from "@/generated/prisma/enums";

export const PRODUCT_TYPES: { value: ProductType; label: string; icon: LucideIcon; hint: string }[] = [
  { value: "MAINTENANCE", label: "Maintenance", icon: ShieldCheck, hint: "Website or software care. Shows an update log to the client." },
  { value: "AD_CAMPAIGN", label: "Ad campaign", icon: Megaphone, hint: "Meta, Google or other ad management." },
  { value: "DEVELOPMENT", label: "Development", icon: Code, hint: "Websites, apps and custom builds." },
  { value: "DIGITAL_PRODUCT", label: "Digital product", icon: Sparkles, hint: "Themes, plugins, licences, templates." },
  { value: "OTHER", label: "Other", icon: Package, hint: "Anything else you sell." },
];

export function productTypeMeta(type: ProductType) {
  return PRODUCT_TYPES.find((t) => t.value === type) ?? PRODUCT_TYPES[PRODUCT_TYPES.length - 1];
}
