import { prisma } from "./db";

/** Atomically allocate the next document number, e.g. INV-2026-0007. */
export async function nextNumber(prefix: "INV" | "QT") {
  const year = new Date().getUTCFullYear();
  const key = `${prefix}-${year}`;
  const counter = await prisma.counter.upsert({
    where: { key },
    create: { key, value: 1 },
    update: { value: { increment: 1 } },
  });
  return `${key}-${String(counter.value).padStart(4, "0")}`;
}
