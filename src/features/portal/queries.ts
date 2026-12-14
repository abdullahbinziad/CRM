import "server-only";
import { prisma } from "@/lib/db";

const brandSel = { select: { name: true, color: true, currencySymbol: true } } as const;

export const PAYABLE_STATUSES = ["SENT", "PARTIAL", "OVERDUE"] as const;

export async function portalServices(clientId: string) {
  return prisma.service.findMany({
    where: { clientId, status: { not: "CANCELLED" } },
    orderBy: [{ status: "asc" }, { nextDueDate: "asc" }],
    include: { brand: brandSel, product: { select: { type: true } }, _count: { select: { updates: { where: { visibleToClient: true } } } } },
  });
}

export async function portalInvoices(clientId: string) {
  return prisma.invoice.findMany({
    where: { clientId, status: { notIn: ["DRAFT"] } },
    orderBy: [{ issueDate: "desc" }],
    include: { brand: { select: { id: true, name: true, color: true, currencySymbol: true, sslEnabled: true } } },
  });
}

export async function portalDocuments(clientId: string) {
  const [quotations, proposals] = await Promise.all([
    prisma.quotation.findMany({ where: { clientId, status: { not: "DRAFT" } }, orderBy: { issueDate: "desc" }, include: { brand: brandSel } }),
    prisma.proposal.findMany({ where: { clientId, status: { not: "DRAFT" } }, orderBy: { createdAt: "desc" }, include: { brand: brandSel, quotation: { select: { total: true } } } }),
  ]);
  return { quotations, proposals };
}

export async function recentUpdates(clientId: string, take = 6) {
  return prisma.updateLog.findMany({
    where: { visibleToClient: true, OR: [{ service: { clientId } }, { project: { clientId } }] },
    orderBy: { performedAt: "desc" },
    take,
    include: { service: { select: { id: true, name: true } }, project: { select: { name: true } } },
  });
}
