// Backs the Approve / Reject page on the portfolio site (?moderate=approve|reject&id=..&token=..).
// Supabase serves function HTML as plain text, so the confirm screen lives on the site and calls this as JSON.
// JWT verification is OFF for this function: the secret per-row token in Jay's email is the credential.
// POST { id, token, action: "peek" | "approve" | "reject" }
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
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function serviceKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try { const v = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); return v.default ?? Object.values(v)[0] as string; } catch { return ""; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Open the link from your email on the portfolio site." }, 405);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const id = String(b.id ?? ""), token = String(b.token ?? ""), action = String(b.action ?? "");
  if (!UUID.test(id) || !UUID.test(token) || !["peek", "approve", "reject"].includes(action)) return json({ error: "That link isn't valid." }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey());
  const { data: rec, error } = await db.from("recommendations")
    .select("name, title, company, relation, text, status").eq("id", id).eq("moderate_token", token).maybeSingle();
  if (error) { console.error(error); return json({ error: "Something went wrong." }, 500); }
  if (!rec) return json({ error: "That recommendation wasn't found." }, 404);
  if (action === "peek") return json({ ok: true, rec });

  const status = action === "approve" ? "approved" : "rejected";
  const { error: upErr } = await db.from("recommendations")
    .update({ status, moderated_at: new Date().toISOString() }).eq("id", id).eq("moderate_token", token);
  if (upErr) { console.error(upErr); return json({ error: "Something went wrong. Try again." }, 500); }
  return json({ ok: true, status, rec: { ...rec, status } });
});
