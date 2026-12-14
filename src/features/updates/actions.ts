"use server";

import { go } from "@/actions/helpers";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseDateInput, str } from "@/lib/utils";
import { parseUpdateType } from "./constants";

type Target = { serviceId?: string; projectId?: string };

/** Logs an update against a service and/or a project; bumps the project version. */
async function logUpdate(target: Target, fd: FormData, back: string) {
  const user = await requireUser();
  const title = str(fd.get("title"));
  if (!title) go(back, { error: "Say what was done" });
  const toVersion = str(fd.get("toVersion"));
  const project = target.projectId ? await prisma.project.findUnique({ where: { id: target.projectId } }) : null;
  await prisma.$transaction([
    prisma.updateLog.create({
      data: {
        serviceId: target.serviceId ?? null,
        projectId: project?.id ?? null,
        title,
        type: parseUpdateType(fd.get("type")),
        description: str(fd.get("description")),
        fromVersion: str(fd.get("fromVersion")) ?? (toVersion ? (project?.currentVersion ?? null) : null),
        toVersion,
        visibleToClient: fd.get("visibleToClient") === "on",
        performedAt: parseDateInput(fd.get("performedAt")) ?? new Date(),
        createdById: user.id,
      },
    }),
    ...(toVersion && project ? [prisma.project.update({ where: { id: project.id }, data: { currentVersion: toVersion } })] : []),
  ]);
  go(back, { ok: "Update logged" });
}

export async function addServiceUpdate(serviceId: string, fd: FormData) {
  const service = await prisma.service.findUniqueOrThrow({ where: { id: serviceId }, select: { projectId: true } });
  await logUpdate({ serviceId, projectId: service.projectId ?? undefined }, fd, `/services/${serviceId}`);
}

export async function addProjectUpdate(projectId: string, fd: FormData) {
  await logUpdate({ projectId }, fd, `/projects/${projectId}`);
}

export async function deleteUpdate(id: string) {
  await requireUser();
  const log = await prisma.updateLog.delete({ where: { id } });
  go(log.serviceId ? `/services/${log.serviceId}` : log.projectId ? `/projects/${log.projectId}` : "/updates", { ok: "Update removed" });
}
