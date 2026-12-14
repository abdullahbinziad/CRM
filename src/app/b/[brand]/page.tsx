import Link from "next/link";
import { notFound } from "next/navigation";
import { logoUrl } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/b/[brand]">) {
  const { brand: slug } = await params;
  const brand = await prisma.brand.findUnique({ where: { slug }, select: { name: true } });
  return { title: brand ? `${brand.name} blog` : "Blog" };
}

export default async function PublicBlog({ params }: PageProps<"/b/[brand]">) {
  const { brand: slug } = await params;
  const brand = await prisma.brand.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, color: true, logoMime: true, logoVersion: true, website: true },
  });
  if (!brand) notFound();
  const posts = await prisma.post.findMany({ where: { brandId: brand.id, status: "PUBLISHED" }, orderBy: { publishedAt: "desc" } });
  const logo = logoUrl(brand);
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b-4 bg-white" style={{ borderColor: brand.color }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt={brand.name} className="max-h-10" /> : <span className="text-xl font-bold" style={{ color: brand.color }}>{brand.name}</span>}
          {brand.website && <a href={brand.website.startsWith("http") ? brand.website : `https://${brand.website}`} className="text-sm text-slate-500 hover:underline">{brand.website}</a>}
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="mb-8 text-3xl font-bold text-slate-900">Blog</h1>
        {posts.length === 0 && <p className="text-slate-500">No posts yet.</p>}
        <div className="space-y-10">
          {posts.map((p) => (
            <article key={p.id}>
              <Link href={`/b/${brand.slug}/${p.slug}`} className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.coverImageUrl && <img src={p.coverImageUrl} alt="" className="mb-4 aspect-[2/1] w-full rounded-xl object-cover" />}
                <h2 className="text-xl font-semibold text-slate-900 group-hover:underline">{p.title}</h2>
                <div className="mt-1 text-sm text-slate-500">{formatDate(p.publishedAt)}</div>
                {p.excerpt && <p className="mt-2 text-slate-600">{p.excerpt}</p>}
              </Link>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
