"use server";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { emailPortalLink } from "@/lib/emails";
import { brandFromForm } from "@/lib/brand";
import { newToken, parseDateInput, str } from "@/lib/utils";
import type { ClientKind, LeadStatus, ProjectType, UpdateType } from "@/generated/prisma/enums";
import { revalidatePath } from "next/cache";
import { emailMsg, go } from "./helpers";

function clientData(fd: FormData) {
  return {
    kind: (str(fd.get("kind")) ?? "LEAD") as ClientKind,
    leadStatus: (str(fd.get("leadStatus")) ?? "NEW") as LeadStatus,
    name: str(fd.get("name")) ?? "",
    company: str(fd.get("company")),
    email: str(fd.get("email"))?.toLowerCase() ?? null,
    phone: str(fd.get("phone")),
    address: str(fd.get("address")),
    website: str(fd.get("website")),
    source: str(fd.get("source")),
    birthday: parseDateInput(fd.get("birthday")),
    notesText: str(fd.get("notesText")),
    emailOptOut: fd.get("emailOptOut") === "on",
  };
}

export async function createClient(fd: FormData) {
  await requireUser();
  const data = clientData(fd);
  if (!data.name) go("/clients/new", { error: "Name is required" });
  const brand = await brandFromForm(fd);
  const c = await prisma.client.create({ data: { ...data, brandId: brand.id, portalToken: newToken(), unsubscribeToken: newToken() } });
  go(`/clients/${c.id}`, { ok: `${data.kind === "LEAD" ? "Lead" : "Client"} created` });
}

export async function updateClient(id: string, fd: FormData) {
  await requireUser();
  const data = clientData(fd);
  if (!data.name) go(`/clients/${id}/edit`, { error: "Name is required" });
  const brand = await brandFromForm(fd);
  await prisma.client.update({ where: { id }, data: { ...data, brandId: brand.id } });
  go(`/clients/${id}`, { ok: "Saved" });
}

export async function deleteClient(id: string) {
  await requireUser();
  const [q, i] = await Promise.all([prisma.quotation.count({ where: { clientId: id } }), prisma.invoice.count({ where: { clientId: id } })]);
  if (q + i > 0) go(`/clients/${id}`, { error: "This contact has quotations or invoices, so it can't be deleted" });
  await prisma.client.delete({ where: { id } });
  go("/clients", { ok: "Deleted" });
}

export async function convertToClient(id: string) {
  await requireUser();
  await prisma.client.update({ where: { id }, data: { kind: "CLIENT", leadStatus: "WON" } });
  go(`/clients/${id}`, { ok: "Marked as client" });
}

export async function setLeadStatus(id: string, fd: FormData) {
  await requireUser();
  const status = str(fd.get("leadStatus")) as LeadStatus;
  await prisma.client.update({ where: { id }, data: { leadStatus: status } });
  revalidatePath(`/clients/${id}`);
}

export async function addNote(id: string, fd: FormData) {
  const user = await requireUser();
  const body = str(fd.get("body"));
  if (body) await prisma.clientNote.create({ data: { clientId: id, body, createdById: user.id } });
  revalidatePath(`/clients/${id}`);
}

export async function regeneratePortalToken(id: string) {
  await requireUser();
  await prisma.client.update({ where: { id }, data: { portalToken: newToken() } });
  go(`/clients/${id}`, { ok: "New portal link created. The old link no longer works." });
}

export async function sendPortalLink(id: string) {
  await requireUser();
  const r = await emailPortalLink(id);
  go(`/clients/${id}`, emailMsg(r, "Portal link"));
}

// ---- Projects & update log ---------------------------------------------

export async function createProject(clientId: string, fd: FormData) {
  await requireUser();
  const name = str(fd.get("name"));
  if (!name) go(`/clients/${clientId}`, { error: "Project name is required" });
  const brand = await brandFromForm(fd);
  const p = await prisma.project.create({
    data: {
      clientId,
      brandId: brand.id,
      name,
      type: (str(fd.get("type")) ?? "WEBSITE") as ProjectType,
      url: str(fd.get("url")),
      techStack: str(fd.get("techStack")),
      currentVersion: str(fd.get("currentVersion")),
      description: str(fd.get("description")),
    },
  });
  go(`/projects/${p.id}`, { ok: "Project added" });
}

export async function updateProject(id: string, fd: FormData) {
  await requireUser();
  await prisma.project.update({
    where: { id },
    data: {
      name: str(fd.get("name")) ?? undefined,
      type: (str(fd.get("type")) ?? "WEBSITE") as ProjectType,
      url: str(fd.get("url")),
      techStack: str(fd.get("techStack")),
      currentVersion: str(fd.get("currentVersion")),
      description: str(fd.get("description")),
    },
  });
  go(`/projects/${id}`, { ok: "Project saved" });
}

export async function addUpdateLog(projectId: string, fd: FormData) {
  const user = await requireUser();
  const title = str(fd.get("title"));
  if (!title) go(`/projects/${projectId}`, { error: "Title is required" });
  const toVersion = str(fd.get("toVersion"));
  const project = await prisma.project.findUniqueOrThrow({ where: { id: projectId } });
  await prisma.$transaction([
    prisma.updateLog.create({
      data: {
        projectId,
        title,
        type: (str(fd.get("type")) ?? "UPDATE") as UpdateType,
        description: str(fd.get("description")),
        fromVersion: str(fd.get("fromVersion")) ?? (toVersion ? project.currentVersion : null),
        toVersion,
        visibleToClient: fd.get("visibleToClient") === "on",
        performedAt: parseDateInput(fd.get("performedAt")) ?? new Date(),
        createdById: user.id,
      },
    }),
    ...(toVersion ? [prisma.project.update({ where: { id: projectId }, data: { currentVersion: toVersion } })] : []),
  ]);
  go(`/projects/${projectId}`, { ok: "Update logged" });
}

export async function deleteUpdateLog(id: string) {
  await requireUser();
  const log = await prisma.updateLog.delete({ where: { id } });
  go(`/projects/${log.projectId}`, { ok: "Update removed" });
}
