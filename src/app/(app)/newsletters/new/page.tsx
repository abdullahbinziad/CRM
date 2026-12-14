import { createCampaign } from "@/actions/newsletters";
import { PageHeader } from "@/components/ui";
import { getDefaultBrand, listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { CampaignForm } from "../CampaignForm";

export const metadata = { title: "New newsletter" };

export default async function NewCampaignPage({ searchParams }: PageProps<"/newsletters/new">) {
  const sp = await searchParams;
  const post = typeof sp.postId === "string" ? await prisma.post.findUnique({ where: { id: sp.postId } }) : null;
  const [brand, brands] = await Promise.all([getDefaultBrand(), listBrands()]);
  const brandId = post?.brandId ?? brand.id;
  const posts = await prisma.post.findMany({ where: { brandId, status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, select: { id: true, title: true } });
  return (
    <>
      <PageHeader title="New newsletter" />
      <CampaignForm
        action={createCampaign}
        brands={brands}
        brandId={brandId}
        posts={posts}
        defaults={post ? { subject: post.title, body: post.excerpt ? `${post.excerpt}\n` : post.content.slice(0, 600), postId: post.id } : undefined}
      />
    </>
  );
}
