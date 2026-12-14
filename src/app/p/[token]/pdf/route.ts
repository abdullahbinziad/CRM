import { proposalPdf } from "@/features/proposals/pdf";
import { prisma } from "@/lib/db";

export async function GET(_req: Request, ctx: RouteContext<"/p/[token]/pdf">) {
  const { token } = await ctx.params;
  const p = await prisma.proposal.findUnique({ where: { publicToken: token }, select: { id: true } });
  if (!p) return new Response("Not found", { status: 404 });
  const { buffer, filename } = await proposalPdf(p.id);
  return new Response(new Uint8Array(buffer), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${filename}"` },
  });
}
