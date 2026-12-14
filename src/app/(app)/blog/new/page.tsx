import { createPost } from "@/actions/blog";
import { PageHeader } from "@/components/ui";
import { getDefaultBrand, listBrands } from "@/lib/brand";
import { PostForm } from "../PostForm";

export const metadata = { title: "New post" };

export default async function NewPostPage() {
  const [brand, brands] = await Promise.all([getDefaultBrand(), listBrands()]);
  return (
    <>
      <PageHeader title="New blog post" />
      <PostForm action={createPost} brands={brands} brandId={brand.id} />
    </>
  );
}
