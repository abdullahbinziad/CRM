import { addCycle, parseCycle } from "@/lib/billing-cycle";
import { num, parseDateInput, round2, str } from "@/lib/utils";
import { parseServiceStatus } from "./constants";

/** Reads the service form posted by <ServiceForm>. */
export function parseServiceForm(fd: FormData) {
  const cycle = parseCycle(fd.get("cycle"));
  const startDate = parseDateInput(fd.get("startDate")) ?? new Date();
  const nextDueRaw = parseDateInput(fd.get("nextDueDate"));
  return {
    clientId: str(fd.get("clientId")),
    productId: str(fd.get("productId")),
    projectId: str(fd.get("projectId")),
    name: str(fd.get("name")),
    description: str(fd.get("description")),
    url: str(fd.get("url")),
    cycle,
    price: round2(Math.max(0, num(str(fd.get("price"))))),
    status: parseServiceStatus(fd.get("status")),
    startDate,
    // One-time services have no due date; recurring ones default to one cycle after start.
    nextDueDate: cycle === "ONE_TIME" ? null : (nextDueRaw ?? addCycle(startDate, cycle)),
    autoRenew: fd.get("autoRenew") === "on",
    adminNotes: str(fd.get("adminNotes")),
  };
}
