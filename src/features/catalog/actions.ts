"use server";

import { go } from "@/actions/helpers";
import { requireUser } from "@/lib/auth";
import { brandFromForm } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { str } from "@/lib/utils";
import { parseProductForm } from "./form-data";

/** A group may only hold products of its own brand. */
async function validGroupId(groupId: string | null, brandId: string) {
  if (!groupId) return null;
  const g = await prisma.productGroup.findUnique({ where: { id: groupId }, select: { brandId: true } });
  return g?.brandId === brandId ? groupId : null;
}

export async function createProduct(fd: FormData) {
  await requireUser();
  const f = parseProductForm(fd);
  if (!f.name) go("/catalog/new", { error: "Product name is required" });
  if (!f.prices.length) go("/catalog/new", { error: "Add a price for at least one billing cycle" });
  const brand = await brandFromForm(fd);
  const { prices, ...data } = f;
  const product = await prisma.product.create({
    data: { ...data, name: f.name, brandId: brand.id, groupId: await validGroupId(f.groupId, brand.id), prices: { create: prices } },
  });
  go(`/catalog/${product.id}`, { ok: "Product created" });
}

export async function updateProduct(id: string, fd: FormData) {
  await requireUser();
  const f = parseProductForm(fd);
  if (!f.name) go(`/catalog/${id}`, { error: "Product name is required" });
  if (!f.prices.length) go(`/catalog/${id}`, { error: "Add a price for at least one billing cycle" });
  const current = await prisma.product.findUniqueOrThrow({ where: { id }, select: { brandId: true } });
  const { prices, ...data } = f;
  // Brand never changes after creation: services and invoices already point at it.
  await prisma.$transaction([
    prisma.productPrice.deleteMany({ where: { productId: id } }),
    prisma.product.update({
      where: { id },
      data: { ...data, name: f.name, groupId: await validGroupId(f.groupId, current.brandId), prices: { create: prices } },
    }),
  ]);
  go(`/catalog/${id}`, { ok: "Saved" });
}

export async function setProductArchived(id: string, archived: boolean) {
  await requireUser();
  await prisma.product.update({ where: { id }, data: { archived } });
  go(`/catalog/${id}`, { ok: archived ? "Product archived. Existing services keep working." : "Product restored" });
}

export async function deleteProduct(id: string) {
  await requireUser();
  const used = await prisma.service.count({ where: { productId: id } });
  if (used) go(`/catalog/${id}`, { error: `${used} services use this product. Archive it instead.` });
  await prisma.product.delete({ where: { id } });
  go("/catalog", { ok: "Product deleted" });
}

export async function createGroup(fd: FormData) {
  await requireUser();
  const name = str(fd.get("name"));
  if (!name) go("/catalog", { error: "Group name is required" });
  const brand = await brandFromForm(fd);
  const position = await prisma.productGroup.count({ where: { brandId: brand.id } });
  await prisma.productGroup.create({ data: { name, brandId: brand.id, description: str(fd.get("description")), position } });
  go("/catalog", { ok: `Group "${name}" added to ${brand.name}` });
}

export async function deleteGroup(id: string) {
  await requireUser();
  await prisma.productGroup.delete({ where: { id } });
  go("/catalog", { ok: "Group removed. Its products are now ungrouped." });
}
