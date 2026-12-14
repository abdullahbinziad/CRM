import { notFound } from "next/navigation";
import { deleteCampaign, sendCampaign, sendTest, updateCampaign } from "@/actions/newsletters";
import { SubmitButton } from "@/components/client-bits";
import { Badge, PageHeader, Section } from "@/components/ui";
import { getBrand, listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { audienceWhere, renderCampaign } from "@/lib/newsletter";
import { formatDate } from "@/lib/utils";
import { CampaignForm } from "../CampaignForm";

export default async function CampaignPage({ params }: PageProps<"/newsletters/[id]">) {
  const { id } = await params;
  const c = await prisma.campaign.findUnique({ where: { id }, include: { post: true } });
  if (!c) notFound();
  const [brand, brands, posts, audienceCount, stats, failed] = await Promise.all([
    getBrand(c.brandId),
    listBrands(true),
    prisma.post.findMany({ where: { brandId: c.brandId, status: "PUBLISHED" }, select: { id: true, title: true } }),
    prisma.client.count({ where: audienceWhere(c) }),
    prisma.campaignRecipient.groupBy({ by: ["status"], where: { campaignId: id }, _count: true }),
    prisma.campaignRecipient.findMany({ where: { campaignId: id, status: "FAILED" }, take: 20 }),
  ]);
  const count = (s: string) => stats.find((x) => x.status === s)?._count ?? 0;
  const preview = renderCampaign(brand, c);
  const draft = c.status === "DRAFT";

  return (
    <>
      <PageHeader
        title={c.subject}
        subtitle={<span className="flex items-center gap-2">{brand.name} <Badge value={c.status === "SENDING" ? "PARTIAL" : c.status === "SENT" ? "PAID" : "DRAFT"} label={c.status.charAt(0) + c.status.slice(1).toLowerCase()} /></span>}
        actions={
          <>
            <form action={sendTest.bind(null, c.id)}><SubmitButton className="btn-secondary">Send test to me</SubmitButton></form>
            {draft && (
              <form action={sendCampaign.bind(null, c.id)}>
                <SubmitButton className="btn-success" confirm={`Send this newsletter to ${audienceCount} contacts now?`}>Send to {audienceCount} contacts</SubmitButton>
              </form>
            )}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          {draft ? (
            <CampaignForm action={updateCampaign.bind(null, c.id)} campaign={c} brands={brands} brandId={c.brandId} posts={posts} />
          ) : (
            <Section title="Delivery">
              <div className="grid grid-cols-3 gap-4 p-4 text-center">
                <div><div className="text-2xl font-semibold text-emerald-600">{count("SENT")}</div><div className="text-xs text-slate-500">Sent</div></div>
                <div><div className="text-2xl font-semibold text-amber-600">{count("PENDING")}</div><div className="text-xs text-slate-500">Waiting</div></div>
                <div><div className="text-2xl font-semibold text-red-600">{count("FAILED")}</div><div className="text-xs text-slate-500">Failed / skipped</div></div>
              </div>
              {c.sentAt && <p className="px-4 pb-4 text-sm text-slate-500">Finished {formatDate(c.sentAt)}</p>}
              {failed.length > 0 && (
                <ul className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
                  {failed.map((f) => <li key={f.id} className="p-3"><span className="font-medium">{f.email}</span> <span className="text-xs text-red-600">{f.error}</span></li>)}
                </ul>
              )}
            </Section>
          )}
          {draft && (
            <form action={deleteCampaign.bind(null, c.id)} className="flex justify-end">
              <SubmitButton className="btn-danger" confirm="Delete this draft?">Delete draft</SubmitButton>
            </form>
          )}
        </div>
        <Section title="Email preview">
          <iframe title="Preview" srcDoc={preview} className="h-[720px] w-full border-0" sandbox="" />
        </Section>
      </div>
    </>
  );
}
