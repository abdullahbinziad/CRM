import type { BillingCycle, BillingType, ProductType } from "@/generated/prisma/enums";
import { RECURRING_CYCLES } from "@/lib/billing-cycle";
import { num, round2, str } from "@/lib/utils";
import { PRODUCT_TYPES } from "./constants";

export type ProductInput = {
  name: string | null;
  groupId: string | null;
  type: ProductType;
  billingType: BillingType;
  description: string | null;
  features: string | null;
  taxable: boolean;
  showInPortal: boolean;
  prices: { cycle: BillingCycle; price: number; setupFee: number }[];
};

/**
 * Reads the product form. Prices come in as price_<CYCLE> / setup_<CYCLE>;
 * a blank price means that cycle is not offered.
 */
export function parseProductForm(fd: FormData): ProductInput {
  const type = (PRODUCT_TYPES.some((t) => t.value === fd.get("type")) ? fd.get("type") : "OTHER") as ProductType;
  const billingType: BillingType = fd.get("billingType") === "ONE_TIME" ? "ONE_TIME" : "RECURRING";
  const cycles: BillingCycle[] = billingType === "ONE_TIME" ? ["ONE_TIME"] : RECURRING_CYCLES;
  const prices = cycles.flatMap((cycle) => {
    const raw = str(fd.get(`price_${cycle}`));
    if (raw === null) return [];
    return [{ cycle, price: round2(Math.max(0, num(raw))), setupFee: round2(Math.max(0, num(str(fd.get(`setup_${cycle}`))))) }];
  });
  return {
    name: str(fd.get("name")),
    groupId: str(fd.get("groupId")),
    type,
    billingType,
    description: str(fd.get("description")),
    features: str(fd.get("features")),
    taxable: fd.get("taxable") === "on",
    showInPortal: fd.get("showInPortal") === "on",
    prices,
  };
}
