"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth";
import { BRAND_COOKIE } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { num, str } from "@/lib/utils";
import { go } from "./helpers";

export async function switchBrand(brandId: string) {
  await requireUser();
  const jar = await cookies();
  jar.set(BRAND_COOKIE, brandId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "brand";
}

function prefix(v: FormDataEntryValue | null, d: string) {
  const p = (str(v) ?? d).toUpperCase().replace(/[^A-Z0-9-]/g, "");
  return p || d;
}

async function readLogo(fd: FormData): Promise<{ logo: Uint8Array<ArrayBuffer>; logoMime: string } | "invalid" | null> {
  const f = fd.get("logo");
  if (!(f instanceof File) || f.size === 0) return null;
  if (!["image/png", "image/jpeg"].includes(f.type) || f.size > 1024 * 1024) return "invalid";
  return { logo: new Uint8Array(await f.arrayBuffer()), logoMime: f.type };
}

async function readSignature(fd: FormData): Promise<{ signature: Uint8Array<ArrayBuffer>; signatureMime: string } | "invalid" | null> {
  const f = fd.get("signature");
  if (!(f instanceof File) || f.size === 0) return null;
  if (!["image/png", "image/jpeg"].includes(f.type) || f.size > 512 * 1024) return "invalid";
  return { signature: new Uint8Array(await f.arrayBuffer()), signatureMime: f.type };
}

function brandData(fd: FormData) {
  return {
    name: str(fd.get("name")) ?? "",
    color: /^#[0-9a-fA-F]{6}$/.test(String(fd.get("color"))) ? String(fd.get("color")) : "#4f46e5",
    email: str(fd.get("email")),
    phone: str(fd.get("phone")),
    address: str(fd.get("address")),
    website: str(fd.get("website")),
    currencySymbol: str(fd.get("currencySymbol")) ?? "৳",
    defaultTaxRate: num(str(fd.get("defaultTaxRate")) ?? 0),
    paymentInstructions: str(fd.get("paymentInstructions")),
    invoicePrefix: prefix(fd.get("invoicePrefix"), "INV"),
    quotePrefix: prefix(fd.get("quotePrefix"), "QT"),
    proposalPrefix: prefix(fd.get("proposalPrefix"), "PRP"),
    mailFromName: str(fd.get("mailFromName")),
    mailFromEmail: str(fd.get("mailFromEmail")),
    sslEnabled: fd.get("sslEnabled") === "on",
    sslSandbox: fd.get("sslSandbox") === "on",
    sslStoreId: str(fd.get("sslStoreId")),
    signatoryName: str(fd.get("signatoryName")),
    signatoryTitle: str(fd.get("signatoryTitle")),
  };
}

export async function createBrand(fd: FormData) {
  await requireAdmin();
  const data = brandData(fd);
  if (!data.name) go("/brands", { error: "Brand name is required" });
  let slug = slugify(data.name);
  if (await prisma.brand.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  const logo = await readLogo(fd);
  if (logo === "invalid") go("/brands", { error: "Logo must be a PNG or JPG under 1 MB" });
  const signature = await readSignature(fd);
  if (signature === "invalid") go("/brands", { error: "Signature must be a PNG or JPG under 512 KB" });
  const brand = await prisma.brand.create({
    data: {
      ...data,
      slug,
      sslStorePassword: str(fd.get("sslStorePassword")),
      ...(logo ? { ...logo, logoVersion: 1 } : {}),
      ...(signature ? { ...signature, signatureVersion: 1 } : {}),
    },
  });
  go(`/brands/${brand.id}`, { ok: `${brand.name} created` });
}

export async function updateBrand(id: string, fd: FormData) {
  await requireAdmin();
  const data = brandData(fd);
  if (!data.name) go(`/brands/${id}`, { error: "Brand name is required" });
  const logo = await readLogo(fd);
  if (logo === "invalid") go(`/brands/${id}`, { error: "Logo must be a PNG or JPG under 1 MB" });
  const signature = await readSignature(fd);
  if (signature === "invalid") go(`/brands/${id}`, { error: "Signature must be a PNG or JPG under 512 KB" });
  const password = str(fd.get("sslStorePassword"));
  await prisma.brand.update({
    where: { id },
    data: {
      ...data,
      ...(password ? { sslStorePassword: password } : {}),
      ...(logo ? { ...logo, logoVersion: { increment: 1 } } : {}),
      ...(fd.get("removeLogo") === "on" && !logo ? { logo: null, logoMime: null } : {}),
      ...(signature ? { ...signature, signatureVersion: { increment: 1 } } : {}),
      ...(fd.get("removeSignature") === "on" && !signature ? { signature: null, signatureMime: null } : {}),
    },
  });
  go(`/brands/${id}`, { ok: "Brand saved" });
}

export async function setBrandArchived(id: string, archived: boolean) {
  await requireAdmin();
  const active = await prisma.brand.count({ where: { archived: false } });
  if (archived && active <= 1) go(`/brands/${id}`, { error: "You need at least one active brand" });
  await prisma.brand.update({ where: { id }, data: { archived } });
  go(`/brands/${id}`, { ok: archived ? "Brand archived" : "Brand restored" });
}
