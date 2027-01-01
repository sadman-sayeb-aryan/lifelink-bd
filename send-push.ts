// Supabase Edge Function "send-push" (JWT verification OFF; protected by HOOK_SECRET)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const env = (k: string) => Deno.env.get(k)!;
webpush.setVapidDetails("mailto:sadmansayebaryan@gmail.com", env("VAPID_PUBLIC"), env("VAPID_PRIVATE"));
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
const TEXT: Record<string, string[]> = {
  donor_on_way: ["A donor is on the way", "একজন দাতা আসছেন"],
  donor_arrived: ["A donor has arrived", "একজন দাতা পৌঁছেছেন"],
  can_donate_again: ["You can donate blood again", "আপনি আবার রক্ত দিতে পারেন"],
  blood_needed: ["Blood needed near you", "আপনার কাছে রক্ত প্রয়োজন"],
  donor_accepted: ["A donor accepted", "একজন দাতা রাজি হয়েছেন"],
  confirm_donation: ["Please confirm your donation", "আপনার রক্তদান নিশ্চিত করুন"],
  contact_request: ["Someone asked for your number", "কেউ আপনার নম্বর চাইছেন"],
  contact_accepted: ["A donor shared their number", "একজন দাতা নম্বর দিয়েছেন"],
  backup_needed: ["You are now needed. You moved up from backup.", "এখন আপনাকে প্রয়োজন। আপনি বিকল্প থেকে নিশ্চিত দাতা হয়েছেন।"],
  donor_withdrew: ["A donor withdrew", "একজন দাতা সরে গেছেন"],
  request_updated: ["A request was updated", "অনুরোধ হালনাগাদ হয়েছে"],
  request_fulfilled: ["A request was fulfilled", "অনুরোধ পূরণ হয়েছে"],
  request_cancelled: ["A request was cancelled", "একটি অনুরোধ বাতিল হয়েছে"],
};
Deno.serve(async (req) => {
  const secret = Deno.env.get("HOOK_SECRET");
  if (!secret || req.headers.get("x-hook-secret") !== secret) return new Response("no", { status: 401 });
  const { record } = await req.json();
  if (record.silent) return new Response("quiet");
  const { data } = await db.from("push_subs").select("*").eq("user_id", record.user_id);
  // for a blood alert, put the group, hospital, distance and time on the lock screen
  let r: any = null, km: number | null = null;
  if (record.request_id && (record.kind === "blood_needed" || record.kind === "backup_needed")) {
    r = (await db.from("blood_requests").select("abo,rh,hospital,area,needed_by,priority").eq("id", record.request_id).maybeSingle()).data;
    km = (await db.from("request_matches").select("distance_km").eq("request_id", record.request_id).eq("donor", record.user_id).maybeSingle()).data?.distance_km ?? null;
  }
  const critical = r?.priority === "critical";
  const message = (lang: string) => {
    const i = lang === "bn" ? 1 : 0, plain = TEXT[record.kind]?.[i];
    const url = record.kind.startsWith("contact_") ? "donors.html" : record.request_id ? `activity.html?r=${record.request_id}` : "activity.html";
    if (!r) return { body: plain, url };
    const by = new Date(r.needed_by).toLocaleString(i ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    const level = critical ? (i ? "🚨 অতি জরুরি" : "🚨 CRITICAL") : r.priority === "urgent" ? (i ? "জরুরি" : "Urgent") : "";
    const title = `${level ? level + ": " : ""}${r.abo}${r.rh} ${i ? "রক্ত প্রয়োজন" : "blood needed"}`;
    const where = `${r.hospital}, ${r.area}${km != null ? ` · ${km} ${i ? "কিমি" : "km"}` : ""} · ${i ? "প্রয়োজন" : "by"} ${by}`;
    return { title, body: record.kind === "backup_needed" ? `${plain}\n${where}` : where, url, critical };
  };
  await Promise.all((data ?? []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(message(s.lang)), { urgency: "high", TTL: 86400 }); // phones that are offline get it within a day
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
      else console.error("send-push failed", new URL(s.endpoint).host, code, (e as { body?: string }).body);
    }
  }));
  return new Response("ok");
});
