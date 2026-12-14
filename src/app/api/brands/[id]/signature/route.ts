import { prisma } from "@/lib/db";

export async function GET(_req: Request, ctx: RouteContext<"/api/brands/[id]/signature">) {
  const { id } = await ctx.params;
  const brand = await prisma.brand.findUnique({ where: { id }, select: { signature: true, signatureMime: true } });
  if (!brand?.signature || !brand.signatureMime) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(brand.signature), {
    headers: { "Content-Type": brand.signatureMime, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
