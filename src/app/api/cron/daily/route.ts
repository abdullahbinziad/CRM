import { runDailyAutomations } from "@/lib/automation";

/**
 * Daily automations: quote follow-ups, payment reminders, renewal reminders,
 * birthday emails and status housekeeping.
 * Call once a day with header `Authorization: Bearer $CRON_SECRET`
 * (Vercel Cron sends this automatically when CRON_SECRET is set).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const report = await runDailyAutomations();
  return Response.json(report);
}
