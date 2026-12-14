import { redirect } from "next/navigation";

/**
 * Old private portal links (/portal/<token>) opened the whole portal without
 * a password. The portal now needs a login, so these links go to sign in.
 */
export default function LegacyPortalLink() {
  redirect("/portal/login?error=" + encodeURIComponent("The client portal now needs a login. Sign in, or ask us for an invite."));
}
