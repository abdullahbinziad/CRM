import { formatDate } from "@/lib/utils";
import type { MergeContext } from "./blocks";

/** Values for {{merge.fields}} in a proposal's text. */
export function mergeContext(p: { title: string; client: { name: string; company: string | null }; brand: { name: string } }): MergeContext {
  return {
    "client.name": p.client.name,
    "client.company": p.client.company ?? p.client.name,
    "brand.name": p.brand.name,
    "proposal.title": p.title,
    today: formatDate(new Date()),
  };
}
