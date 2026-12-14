import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePost, updatePost } from "@/actions/blog";
import { SubmitButton } from "@/components/client-bits";
import { PageHeader } from "@/components/ui";
import { listBrands } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { PostForm } from "../PostForm";

export default async function EditPostPage({ params }: PageProps<"/blog/[id]">) {
  const { id } = await params;
  const [post, brands] = await Promise.all([prisma.post.findUnique({ where: { id }, include: { brand: true } }), listBrands(true)]);
  if (!post) notFound();
  const url = `/b/${post.brand.slug}/${post.slug}`;
  return (
    <>
      <PageHeader
        title={post.title}
        subtitle={post.status === "PUBLISHED" ? <a href={url} target="_blank" className="link">View public post ↗</a> : "Draft: not public yet"}
        actions={
          <>
            <Link href={`/newsletters/new?postId=${post.id}`} className="btn-secondary">Send as newsletter</Link>
            <form action={deletePost.bind(null, post.id)}>
              <SubmitButton className="btn-danger" confirm="Delete this post?">Delete</SubmitButton>
            </form>
          </>
        }
      />
      <PostForm action={updatePost.bind(null, post.id)} post={post} brands={brands} brandId={post.brandId} />
    </>
  );
}
