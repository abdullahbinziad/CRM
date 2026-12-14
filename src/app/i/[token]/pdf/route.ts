import { prisma } from "@/lib/db";
import { invoicePdf } from "@/lib/pdf";

export async function GET(_req: Request, ctx: RouteContext<"/i/[token]/pdf">) {
  const { token } = await ctx.params;
  const inv = await prisma.invoice.findUnique({ where: { publicToken: token }, select: { id: true } });
  if (!inv) return new Response("Not found", { status: 404 });
  const { buffer, filename } = await invoicePdf(inv.id);
  return new Response(new Uint8Array(buffer), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${filename}"` },
  });
}
