import Link from "next/link";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { byBrand, getActiveBrand } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Blog" };

export default async function BlogPage() {
  const active = await getActiveBrand();
  const posts = await prisma.post.findMany({
    where: byBrand(active),
    orderBy: { updatedAt: "desc" },
    include: { brand: { select: { name: true, slug: true } } },
  });
  return (
    <>
      <PageHeader
        title="Blog"
        subtitle={
          active ? (
            <>Public blog: <a href={`/b/${active.slug}`} target="_blank" className="link">/b/{active.slug}</a></>
          ) : (
            "Posts from all brands. Each brand has its own public blog."
          )
        }
        actions={<Link href="/blog/new" className="btn-primary">+ New post</Link>}
      />
      <div className="card overflow-x-auto">
        {posts.length === 0 ? (
          <Empty>No posts yet. Write one and send it to your clients as a newsletter.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Title</th>{!active && <th>Brand</th>}<th>Published</th><th>Updated</th><th className="text-right">Status</th></tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/blog/${p.id}`} className="link">{p.title}</Link><div className="text-xs text-slate-500">{p.excerpt}</div></td>
                  {!active && <td className="text-slate-500">{p.brand.name}</td>}
                  <td className="text-slate-500">{formatDate(p.publishedAt)}</td>
                  <td className="text-slate-500">{formatDate(p.updatedAt)}</td>
                  <td className="text-right"><Badge value={p.status === "PUBLISHED" ? "PAID" : "DRAFT"} label={p.status === "PUBLISHED" ? "Published" : "Draft"} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
