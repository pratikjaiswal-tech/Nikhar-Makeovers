import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Cache-Control": "no-store",
};
const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: cors });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Use POST" });
  try {
    const { id, thumbnail } = await req.json();
    if (
      typeof id !== "string" ||
      !/^[a-f0-9-]{36}$/.test(id) ||
      typeof thumbnail !== "boolean"
    )
      return reply(400, { error: "Invalid request" });
    const url = Deno.env.get("SUPABASE_URL")!;
    // Always query as a public visitor, even when called by a signed-in owner.
    const visitor = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      auth: { persistSession: false },
    });
    const { data: item, error } = await visitor
      .from("media_items")
      .select("media_type,storage_path,thumbnail_path")
      .eq("id", id)
      .eq("status", "published")
      .maybeSingle();
    if (error)
      return reply(503, { error: "Portfolio temporarily unavailable" });
    const path = thumbnail ? item?.thumbnail_path : item?.storage_path;
    if (!item || !path) return reply(404, { error: "Media unavailable" });
    const signer = createClient(
      url,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );
    const bucket = thumbnail
      ? "video-thumbnails"
      : item.media_type === "video"
        ? "portfolio-videos"
        : "gallery-images";
    const { data, error: signError } = await signer.storage
      .from(bucket)
      .createSignedUrl(path, 120);
    if (signError) return reply(404, { error: "Media unavailable" });
    return reply(200, { url: data.signedUrl });
  } catch {
    return reply(400, { error: "Invalid request" });
  }
});
