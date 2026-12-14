import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ServiceStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";

export async function listServices(opts: { brandId?: string | null; status?: ServiceStatus | "LIVE" | null; q?: string | null }) {
  const where: Prisma.ServiceWhereInput = {
    ...(opts.brandId ? { brandId: opts.brandId } : {}),
    ...(opts.status === "LIVE" ? { status: { in: ["PENDING", "ACTIVE", "ON_HOLD"] } } : opts.status ? { status: opts.status } : {}),
    ...(opts.q
      ? { OR: [{ name: { contains: opts.q, mode: "insensitive" } }, { client: { name: { contains: opts.q, mode: "insensitive" } } }] }
      : {}),
  };
  return prisma.service.findMany({
    where,
    orderBy: [{ nextDueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    include: {
      client: { select: { id: true, name: true, company: true } },
      product: { select: { id: true, name: true, type: true } },
      brand: { select: { name: true, color: true, currencySymbol: true } },
    },
  });
}

export async function countServicesByStatus(brandId: string | null) {
  const rows = await prisma.service.groupBy({ by: ["status"], where: brandId ? { brandId } : {}, _count: true });
  return Object.fromEntries(rows.map((r) => [r.status, r._count])) as Partial<Record<ServiceStatus, number>>;
}

export async function getService(id: string) {
  return prisma.service.findUnique({
    where: { id },
    include: {
      client: true,
      product: { select: { id: true, name: true, type: true, features: true } },
      project: true,
      brand: { select: { id: true, name: true, currencySymbol: true } },
      invoices: { orderBy: { createdAt: "desc" } },
      updates: { orderBy: { performedAt: "desc" }, include: { createdBy: { select: { name: true } } } },
    },
  });
}
