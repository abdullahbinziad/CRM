"use server";

import { requireUser } from "@/lib/auth";
import { brandFromForm } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/markdown";
import { str } from "@/lib/utils";
import type { PostStatus } from "@/generated/prisma/enums";
import { go } from "./helpers";

async function uniqueSlug(brandId: string, base: string, exceptId?: string) {
  let slug = base;
  for (let i = 2; ; i++) {
    const hit = await prisma.post.findUnique({ where: { brandId_slug: { brandId, slug } } });
    if (!hit || hit.id === exceptId) return slug;
    slug = `${base}-${i}`;
  }
}

function parse(fd: FormData) {
  return {
    title: str(fd.get("title")) ?? "",
    excerpt: str(fd.get("excerpt")),
    content: String(fd.get("content") ?? ""),
    coverImageUrl: str(fd.get("coverImageUrl")),
    status: (fd.get("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT") as PostStatus,
  };
}

export async function createPost(fd: FormData) {
  await requireUser();
  const f = parse(fd);
  if (!f.title || !f.content.trim()) go("/blog/new", { error: "Title and content are required" });
  const brand = await brandFromForm(fd);
  const slug = await uniqueSlug(brand.id, slugify(str(fd.get("slug")) ?? f.title));
  const post = await prisma.post.create({
    data: { ...f, brandId: brand.id, slug, publishedAt: f.status === "PUBLISHED" ? new Date() : null },
  });
  go(`/blog/${post.id}`, { ok: f.status === "PUBLISHED" ? "Post published" : "Draft saved" });
}

export async function updatePost(id: string, fd: FormData) {
  await requireUser();
  const f = parse(fd);
  if (!f.title || !f.content.trim()) go(`/blog/${id}`, { error: "Title and content are required" });
  const existing = await prisma.post.findUniqueOrThrow({ where: { id } });
  const slug = await uniqueSlug(existing.brandId, slugify(str(fd.get("slug")) ?? f.title), id);
  await prisma.post.update({
    where: { id },
    data: { ...f, slug, publishedAt: f.status === "PUBLISHED" ? (existing.publishedAt ?? new Date()) : null },
  });
  go(`/blog/${id}`, { ok: "Post saved" });
}

export async function deletePost(id: string) {
  await requireUser();
  await prisma.post.delete({ where: { id } });
  go("/blog", { ok: "Post deleted" });
}
