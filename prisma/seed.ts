/**
 * Seeds the first admin user (from ADMIN_EMAIL / ADMIN_PASSWORD) and default settings.
 * Set SEED_DEMO=1 to also add demo clients, quotations, invoices and maintenance plans.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const token = () => randomBytes(24).toString("base64url");
const days = (n: number) => new Date(Date.now() + n * 86_400_000);

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 8) throw new Error("Set ADMIN_PASSWORD (min 8 chars) before seeding");

  await prisma.settings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  let brand = await prisma.brand.findFirst({ orderBy: { createdAt: "asc" } });
  if (!brand) {
    brand = await prisma.brand.create({ data: { name: process.env.BRAND_NAME || "Flexi Technology", slug: "main" } });
    console.log(`Brand: ${brand.name}`);
  }
  const admin = await prisma.user.upsert({
    where: { email },
    create: { email, name: process.env.ADMIN_NAME || "Admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) },
    update: {},
  });
  console.log(`Admin user: ${admin.email}`);

  if (process.env.SEED_DEMO !== "1") return;
  if ((await prisma.client.count()) > 0) {
    console.log("Clients already exist, skipping demo data");
    return;
  }

  const rahim = await prisma.client.create({
    data: {
      kind: "CLIENT", leadStatus: "WON", name: "Rahim Uddin", company: "Green Leaf Traders",
      email: "rahim@example.com", phone: "+8801700000001", source: "Referral", portalToken: token(), unsubscribeToken: token(), brandId: brand.id,
      projects: { create: [{ brandId: brand.id, name: "greenleaf.com.bd", type: "WEBSITE", url: "greenleaf.com.bd", techStack: "WordPress + WooCommerce", currentVersion: "6.7" }] },
    },
    include: { projects: true },
  });
  const project = rahim.projects[0];
  const group = await prisma.productGroup.create({ data: { brandId: brand.id, name: "Maintenance" } });
  const product = await prisma.product.create({
    data: {
      brandId: brand.id, groupId: group.id, name: "Website Maintenance (Standard)", type: "MAINTENANCE", billingType: "RECURRING",
      description: "Updates, backups, security and support for your website.",
      features: "Core and plugin updates\nWeekly backup\nUptime monitoring",
      prices: { create: [{ cycle: "MONTHLY", price: 3000 }, { cycle: "YEARLY", price: 30000 }] },
    },
  });
  await prisma.product.create({
    data: {
      brandId: brand.id, name: "Meta Ads Management", type: "AD_CAMPAIGN", billingType: "RECURRING",
      description: "Campaign setup, creatives and weekly optimisation. Ad budget is billed separately.",
      prices: { create: [{ cycle: "MONTHLY", price: 8000 }] },
    },
  });
  const service = await prisma.service.create({
    data: {
      brandId: brand.id, clientId: rahim.id, projectId: project.id, productId: product.id, name: "Website Maintenance (Standard)", cycle: "MONTHLY",
      price: 3000, status: "ACTIVE", startDate: days(-25), nextDueDate: days(5), description: "Core & plugin updates, weekly backup, uptime monitoring",
    },
  });
  await prisma.updateLog.createMany({
    data: [
      { projectId: project.id, serviceId: service.id, type: "VERSION_UPGRADE", title: "WordPress core upgraded", fromVersion: "6.6", toVersion: "6.7", performedAt: days(-12), createdById: admin.id },
      { projectId: project.id, serviceId: service.id, type: "SECURITY", title: "Security patches for 8 plugins", performedAt: days(-5), createdById: admin.id },
      { projectId: project.id, serviceId: service.id, type: "BACKUP", title: "Monthly full backup taken", performedAt: days(-1), createdById: admin.id },
    ],
  });
  await prisma.invoice.create({
    data: {
      number: "INV-DEMO-0001", brandId: brand.id, clientId: rahim.id, title: "Website redesign", status: "PARTIAL", issueDate: days(-20), dueDate: days(-6),
      subtotal: 45000, total: 45000, amountPaid: 20000, publicToken: token(), sentAt: days(-20),
      items: { create: [{ description: "Website redesign", quantity: 1, unitPrice: 45000, amount: 45000 }] },
      payments: { create: [{ amount: 20000, method: "BKASH", reference: "TRX123", paidAt: days(-18) }] },
    },
  });

  const lead = await prisma.client.create({
    data: { kind: "LEAD", leadStatus: "QUOTED", name: "Nusrat Jahan", company: "Bloom Boutique", email: "nusrat@example.com", source: "Facebook", portalToken: token(), unsubscribeToken: token(), brandId: brand.id },
  });
  await prisma.quotation.create({
    data: {
      number: "QT-DEMO-0001", brandId: brand.id, clientId: lead.id, title: "E-commerce website", status: "SENT", sentAt: days(-4), validUntil: days(26),
      subtotal: 80000, total: 80000, publicToken: token(),
      items: { create: [
        { description: "E-commerce website (design + development)", quantity: 1, unitPrice: 65000, amount: 65000, position: 0 },
        { description: "bKash / SSLCommerz payment integration", quantity: 1, unitPrice: 15000, amount: 15000, position: 1 },
      ] },
    },
  });
  console.log("Demo data added");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
