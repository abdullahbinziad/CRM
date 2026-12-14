import { prisma } from "@/lib/db";
import { quotationPdf } from "@/lib/pdf";

export async function GET(_req: Request, ctx: RouteContext<"/q/[token]/pdf">) {
  const { token } = await ctx.params;
  const q = await prisma.quotation.findUnique({ where: { publicToken: token }, select: { id: true } });
  if (!q) return new Response("Not found", { status: 404 });
  const { buffer, filename } = await quotationPdf(q.id);
  return new Response(new Uint8Array(buffer), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${filename}"` },
  });
}
