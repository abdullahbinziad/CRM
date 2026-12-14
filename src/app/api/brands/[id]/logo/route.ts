import { prisma } from "@/lib/db";

export async function GET(_req: Request, ctx: RouteContext<"/api/brands/[id]/logo">) {
  const { id } = await ctx.params;
  const brand = await prisma.brand.findUnique({ where: { id }, select: { logo: true, logoMime: true } });
  if (!brand?.logo || !brand.logoMime) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(brand.logo), {
    headers: { "Content-Type": brand.logoMime, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
