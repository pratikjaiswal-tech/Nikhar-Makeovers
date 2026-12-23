import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["VITE_", "NEXT_PUBLIC_"]);
  const supabaseUrl = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const clientKey =
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (Boolean(supabaseUrl) !== Boolean(clientKey)) {
    throw Error("Configure both the Supabase URL and the publishable key.");
  }
  if (clientKey && !clientKey.startsWith("sb_publishable_")) {
    let role: string | undefined;
    try {
      role = JSON.parse(Buffer.from(clientKey.split(".")[1], "base64url").toString()).role;
    } catch { /* Only a publishable key or legacy anonymous JWT may be embedded. */ }
    if (role !== "anon") throw Error("The browser requires a Supabase publishable or anonymous key.");
  }
  const origin = env.VITE_SITE_ORIGIN ? new URL(env.VITE_SITE_ORIGIN) : null;
  if (
    origin &&
    (origin.protocol !== "https:" ||
      origin.username ||
      origin.password ||
      origin.href !== origin.origin + "/")
  )
    throw Error("Set VITE_SITE_ORIGIN to the production HTTPS origin only.");
  const routes = [
    "/",
    "/about",
    "/services",
    "/services/makeup",
    "/services/hair",
    "/services/skin-beauty",
    "/services/other",
    "/bridal",
    "/gallery",
    "/videos",
    "/booking",
    "/contact",
    "/privacy",
  ];
  return {
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(supabaseUrl || ""),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(
        clientKey || "",
      ),
    },
    plugins: [
      react(),
      tailwind(),
      {
        name: "public-sitemap",
        generateBundle() {
          if (origin)
            this.emitFile({
              type: "asset",
              fileName: "sitemap.xml",
              source:
                '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
                routes
                  .map(
                    (path) =>
                      "<url><loc>" + origin.origin + path + "</loc></url>",
                  )
                  .join("") +
                "</urlset>",
            });
        },
      },
    ],
  };
});
