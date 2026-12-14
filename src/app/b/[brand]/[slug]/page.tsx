import Link from "next/link";
import { notFound } from "next/navigation";
import { logoUrl } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { formatDate } from "@/lib/utils";

async function load(brandSlug: string, slug: string) {
  const brand = await prisma.brand.findUnique({
    where: { slug: brandSlug },
    select: { id: true, name: true, slug: true, color: true, logoMime: true, logoVersion: true },
  });
  if (!brand) return null;
  const post = await prisma.post.findUnique({ where: { brandId_slug: { brandId: brand.id, slug } } });
  if (!post || post.status !== "PUBLISHED") return null;
  return { brand, post };
}

export async function generateMetadata({ params }: PageProps<"/b/[brand]/[slug]">) {
  const { brand, slug } = await params;
  const data = await load(brand, slug);
  return data ? { title: `${data.post.title} · ${data.brand.name}`, description: data.post.excerpt ?? undefined } : { title: "Not found" };
}

export default async function PublicPost({ params }: PageProps<"/b/[brand]/[slug]">) {
  const { brand: brandSlug, slug } = await params;
  const data = await load(brandSlug, slug);
  if (!data) notFound();
  const { brand, post } = data;
  const logo = logoUrl(brand);
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b-4" style={{ borderColor: brand.color }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5">
          <Link href={`/b/${brand.slug}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logo ? <img src={logo} alt={brand.name} className="max-h-10" /> : <span className="text-xl font-bold" style={{ color: brand.color }}>{brand.name}</span>}
          </Link>
          <Link href={`/b/${brand.slug}`} className="text-sm text-slate-500 hover:underline">All posts</Link>
        </div>
      </header>
      <article className="mx-auto max-w-3xl px-4 py-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {post.coverImageUrl && <img src={post.coverImageUrl} alt="" className="mb-6 aspect-[2/1] w-full rounded-xl object-cover" />}
        <h1 className="text-3xl font-bold text-slate-900">{post.title}</h1>
        <div className="mt-2 text-sm text-slate-500">{formatDate(post.publishedAt)}</div>
        <div className="prose-post mt-8" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }} />
      </article>
    </div>
  );
}
