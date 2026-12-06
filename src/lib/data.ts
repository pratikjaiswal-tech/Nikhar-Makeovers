import { createClient } from "@supabase/supabase-js";
import { QueryClient, useQuery } from "@tanstack/react-query";
import initial from "../data/initial.json";
export type Row = Record<string, any>;
export type Content = Record<string, Row[]>;
export const endpoint = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const db = endpoint && key ? createClient(endpoint, key) : null;
db?.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY" && session)
    sessionStorage.setItem("studio-recovery", session.user.id);
  if (event === "SIGNED_OUT") sessionStorage.removeItem("studio-recovery");
});
const visitor =
  endpoint && key
    ? createClient(endpoint, key, {
        auth: {
          storageKey: "nikhar-public",
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      })
    : null;
export function backend() {
  if (!db) throw Error("Connect the Supabase project to use Admin Studio.");
  return db;
}
export const cache = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } },
});
export const contentTables = [
  "website_settings",
  "service_categories",
  "services",
  "media_items",
  "media_categories",
  "media_orderings",
  "bridal_packages",
  "testimonials",
] as const;
export async function readRows(table: string, admin = false): Promise<Row[]> {
  const client = admin ? backend() : visitor!;
  const keyColumn = table === "admin_profiles" ? "user_id" : "id";
  const result: Row[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await client
      .from(table)
      .select("*")
      .order(keyColumn)
      .range(from, from + 499);
    if (error) throw error;
    result.push(...data);
    if (data.length < 500) break;
  }
  return result.sort(
    (a, b) =>
      (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
      String(a.id).localeCompare(String(b.id)),
  );
}
export function useContent(mode: "admin" | "public") {
  return useQuery<Content>({
    queryKey: ["content", mode],
    refetchInterval: 60000,
    queryFn: async () => {
      if (!db && mode === "public")
        return {
          ...Object.fromEntries(contentTables.map((t) => [t, []])),
          ...initial,
        };
      return Object.fromEntries(
        await Promise.all(
          contentTables.map(async (t) => [
            t,
            await readRows(t, mode === "admin"),
          ]),
        ),
      );
    },
  });
}
export async function refresh() {
  await cache.invalidateQueries({ queryKey: ["content"] });
  await cache.invalidateQueries({ queryKey: ["activity"] });
}
export function ordered(c: Content, scope: string): Row[] {
  const ids = new Map(c.media_items.map((m) => [m.id, m]));
  const raw = (key: string) =>
    c.media_orderings
      .filter((o) => o.scope_identifier === key)
      .sort((a, b) => a.sort_position - b.sort_position)
      .map((o) => ids.get(o.media_id))
      .filter((r): r is Row => Boolean(r));
  const cat = c.media_categories.find((r) => r.id === scope);
  return cat && !cat.custom_order
    ? [...raw("photo"), ...raw("video")].filter((r) => r.category_id === scope)
    : raw(scope);
}
export function useAsset(
  item: Row | undefined,
  thumbnail = false,
  admin = false,
) {
  const thumb = thumbnail && Boolean(item?.thumbnail_path);
  const path = thumb ? item?.thumbnail_path : item?.storage_path;
  return useQuery<string | undefined>({
    queryKey: ["asset", admin, item?.id, path, thumb],
    enabled: Boolean(
      db && path && (!thumbnail || thumb || item?.media_type === "photo"),
    ),
    staleTime: 60000,
    refetchInterval: 80000,
    gcTime: 80000,
    queryFn: async () => {
      if (admin) {
        const bucket = thumb
          ? "video-thumbnails"
          : item!.media_type === "video"
            ? "portfolio-videos"
            : "gallery-images";
        const { data, error } = await backend()
          .storage.from(bucket)
          .createSignedUrl(path, 120);
        if (error) throw error;
        return data.signedUrl;
      }
      const { data, error } = await visitor!.functions.invoke("media-url", {
        body: { id: item!.id, thumbnail: thumb },
      });
      if (error) throw error;
      return data.url;
    },
  });
}
export function clearPrivate() {
  cache.removeQueries({
    predicate: (q) =>
      q.queryKey.includes("admin") ||
      q.queryKey[0] === "activity" ||
      (q.queryKey[0] === "asset" && q.queryKey[1] === true),
  });
}
export function readable(e: unknown) {
  const msg = String((e as { message?: string })?.message || e);
  return /foreign key|violates.*reference/i.test(msg)
    ? "This item is still in use. Replace its references or move its media first."
    : /duplicate key/i.test(msg)
      ? "That name, slug or position is already in use."
      : /row.level|permission denied/i.test(msg)
        ? "Access denied. Check your administrator session."
        : /fetch|network/i.test(msg)
          ? "Connection interrupted. Check your network and retry."
          : msg;
}
