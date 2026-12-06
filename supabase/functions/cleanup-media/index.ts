import { createClient } from "npm:@supabase/supabase-js@2";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Cache-Control": "no-store",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  const reply = (s: number, o: object) =>
    Response.json(o, { status: s, headers });
  if (req.method !== "POST") return reply(405, { error: "Use POST" });
  const auth = req.headers.get("Authorization") || "";
  const url = Deno.env.get("SUPABASE_URL")!;
  const client = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const check = await client.rpc("is_admin");
  if (check.error || check.data !== true)
    return reply(403, { error: "Administrator required" });
  const trusted = createClient(
    url,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
  const rows = await trusted.rpc("claim_orphans");
  if (rows.error) return reply(500, { error: "Unable to inspect storage" });
  let removed = 0;
  for (const bucket of [
    "gallery-images",
    "portfolio-videos",
    "video-thumbnails",
  ]) {
    const paths = (rows.data as { bucket: string; path: string }[])
      .filter((o) => o.bucket === bucket)
      .map((o) => o.path);
    if (!paths.length) continue;
    const r = await trusted.storage.from(bucket).remove(paths);
    if (r.error)
      return reply(503, {
        error: "Storage cleanup interrupted. Retry safely.",
      });
    const mark = await trusted.rpc("finish_cleanup", {
      p_bucket: bucket,
      p_paths: paths,
    });
    if (mark.error)
      return reply(503, { error: "Cleanup checkpoint failed. Retry safely." });
    removed += paths.length;
  }
  return reply(200, { removed });
});
