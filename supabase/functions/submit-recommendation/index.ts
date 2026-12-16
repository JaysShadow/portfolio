// Takes a recommendation from the portfolio form, stores it as pending, and emails Jay approve / reject links.
// Secrets: RESEND_API_KEY, OWNER_EMAIL, SITE_ORIGIN (e.g. https://jaysshadow.github.io).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGIN = Deno.env.get("SITE_ORIGIN") ?? "https://jaysshadow.github.io";
const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function serviceKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try { const v = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); return v.default ?? Object.values(v)[0] as string; } catch { return ""; }
}

const RELATIONS = new Set([
  "Managed Jay directly", "Worked with Jay on the same team", "Worked with Jay on another team",
  "Jay managed or mentored me", "Client or stakeholder", "Classmate or professor", "Volunteered together",
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const s = (k: string, max: number) => String(b[k] ?? "").trim().slice(0, max);
  const rec = {
    name: s("name", 80), title: s("title", 80), company: s("company", 80), relation: s("relation", 60),
    text: s("text", 1200), email: s("email", 120), linkedin: s("linkedin", 200) || null,
  };
  if (rec.name.length < 2 || !rec.title || !rec.company) return json({ error: "Please fill in your name, title and company." }, 400);
  if (!RELATIONS.has(rec.relation)) return json({ error: "Please choose how you know Jay." }, 400);
  if (rec.text.length < 60) return json({ error: "Please write at least 60 characters." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email)) return json({ error: "Please enter a valid email." }, 400);
  if (rec.linkedin && !/^https:\/\/([a-z]+\.)?linkedin\.com\//i.test(rec.linkedin)) rec.linkedin = null;

  const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey());

  // Simple flood guard: at most 3 submissions from one email per day.
  const since = new Date(Date.now() - 864e5).toISOString();
  const { count } = await db.from("recommendations").select("id", { count: "exact", head: true }).eq("email", rec.email).gte("created_at", since);
  if ((count ?? 0) >= 3) return json({ error: "You've already sent a few today. Thank you!" }, 429);

  const { data, error } = await db.from("recommendations").insert(rec).select("id, moderate_token").single();
  if (error || !data) { console.error("insert failed", error); return json({ error: "Could not save it. Please try again." }, 500); }

  // The buttons open the portfolio site, which shows the confirm screen and calls moderate-recommendation.
  const base = `${ORIGIN}/portfolio/?id=${data.id}&token=${data.moderate_token}`;
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#1c1917">
      <h2 style="margin:0 0 4px">New recommendation from ${esc(rec.name)}</h2>
      <p style="margin:0 0 16px;color:#57534e">${esc(rec.title)}, ${esc(rec.company)} · ${esc(rec.relation)}</p>
      <blockquote style="margin:0 0 16px;padding:16px;border-left:4px solid #ea580c;background:#fff7ed">${esc(rec.text).replace(/\n/g, "<br>")}</blockquote>
      <p style="margin:0 0 20px;color:#57534e;font-size:14px">Email: ${esc(rec.email)}${rec.linkedin ? ` · <a href="${esc(rec.linkedin)}">LinkedIn</a>` : ""}</p>
      <a href="${base}&moderate=approve" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#c2410c;color:#fff;text-decoration:none;font-weight:bold">Approve and publish</a>
      &nbsp;
      <a href="${base}&moderate=reject" style="display:inline-block;padding:12px 22px;border-radius:10px;border:1px solid #d6d3d1;color:#1c1917;text-decoration:none">Reject</a>
    </div>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Portfolio <onboarding@resend.dev>",
      to: [Deno.env.get("OWNER_EMAIL")],
      reply_to: rec.email,
      subject: `Approve recommendation from ${rec.name}?`,
      html,
    }),
  });
  if (!r.ok) console.error("Resend failed", r.status, await r.text());

  return json({ ok: true });
});
