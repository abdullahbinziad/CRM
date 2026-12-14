import type { ProposalStatus } from "@/generated/prisma/enums";

export const PROPOSAL_STATUSES: ProposalStatus[] = ["DRAFT", "SENT", "VIEWED", "ACCEPTED", "DECLINED"];

/** Proposals the client can still accept or decline. */
export const OPEN_PROPOSAL: ProposalStatus[] = ["DRAFT", "SENT", "VIEWED"];

/** Upload limits for proposal images and videos. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
