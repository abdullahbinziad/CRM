import { NextResponse } from "next/server";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, VIDEO_TYPES } from "@/features/proposals/constants";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { newToken } from "@/lib/utils";

/** Upload an image or short video for a proposal. Returns its public URL. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const fd = await req.formData();
  const file = fd.get("file");
  const brandId = String(fd.get("brandId") ?? "");
  if (!(file instanceof File) || !brandId) return NextResponse.json({ error: "File and brand are required" }, { status: 400 });
  const isImage = IMAGE_TYPES.includes(file.type);
  const isVideo = VIDEO_TYPES.includes(file.type);
  if (!isImage && !isVideo) return NextResponse.json({ error: "Use PNG, JPG, WebP, GIF, MP4, WebM or MOV" }, { status: 400 });
  const max = isImage ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  if (file.size > max) {
    return NextResponse.json({ error: `File is too large (max ${max / 1024 / 1024} MB). For longer videos use a YouTube or Loom link.` }, { status: 400 });
  }
  if (!(await prisma.brand.findUnique({ where: { id: brandId }, select: { id: true } }))) {
    return NextResponse.json({ error: "Unknown brand" }, { status: 400 });
  }
  const id = newToken(18);
  await prisma.proposalFile.create({
    data: { id, brandId, name: file.name.slice(0, 200), mime: file.type, size: file.size, data: Buffer.from(await file.arrayBuffer()) },
  });
  return NextResponse.json({ url: `/files/${id}` });
}
