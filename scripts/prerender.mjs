import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createServer } from "vite";

const output = "dist";
const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const seo = await readJson("src/data/seo.json");
const initial = await readJson("src/data/initial.json");
const content = {
  media_items: [], media_categories: [], media_orderings: [],
  bridal_packages: [], testimonials: [], ...initial,
};
const shell = await readFile(join(output, "index.html"), "utf8");
const css = (await readdir(join(output, "assets"))).find(
  (name) => /^PublicSite-.*\.css$/.test(name),
);
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: "custom",
  define: {
    "import.meta.env.VITE_SUPABASE_URL": '""',
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": '""',
  },
});
try {
  const { default: PublicSite } = await server.ssrLoadModule("/src/public/PublicSite.tsx");
  const { businessSchema } = await server.ssrLoadModule("/src/seo.ts");
  const schema = JSON.stringify(businessSchema(initial.website_settings[0])).replace(/</g, "\\u003c");
  function renderPage(path) {
    const client = new QueryClient();
    client.setQueryData(["content", "public"], content);
    const body = renderToString(React.createElement(
      QueryClientProvider, { client },
      React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(PublicSite)),
    ));
    client.clear();
    return body;
  }
  for (const [path, page] of Object.entries(seo.routes)) {
    const body = renderPage(path);
    const url = seo.origin + path;
    const head = `
    <title>${escape(page.title)}</title>
    <meta name="description" content="${escape(page.description)}" />
    <meta name="robots" content="${seo.noindex.includes(path) ? "noindex, follow" : "index, follow"}" />
    <link rel="canonical" href="${escape(url)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escape(page.title)}" />
    <meta property="og:description" content="${escape(page.description)}" />
    <meta property="og:url" content="${escape(url)}" />
    <meta property="og:image" content="${escape(seo.origin)}/bridal-editorial.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <script id="business-schema" type="application/ld+json">${schema}</script>
    ${css ? `<link rel="stylesheet" href="/assets/${css}" />` : ""}`;
    const html = shell
      .replace(/<meta\s+name="description"[\s\S]*?\/>/i, "")
      .replace(/<title>[\s\S]*?<\/title>/i, "")
      .replace("</head>", head + "\n  </head>")
      .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
    const file = path === "/" ? join(output, "index.html") : join(output, path.slice(1) + ".html");
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, html);
  }
  const notFound = shell
    .replace(/<meta\s+name="description"[\s\S]*?\/>/i, "")
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace("</head>", '<title>Page not found | Nikhar Makeovers</title><meta name="robots" content="noindex, follow" /></head>')
    .replace('<div id="root"></div>', `<div id="root">${renderPage("/page-not-found")}</div>`);
  await writeFile(join(output, "404.html"), notFound);
  const paths = Object.keys(seo.routes);
  await writeFile(join(output, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths.filter((path) => !seo.noindex.includes(path)).map((path) => `<url><loc>${escape(seo.origin + path)}</loc></url>`).join("") + "</urlset>\n");
  await writeFile(join(output, "robots.txt"), `User-agent: *\nDisallow: /admin\nSitemap: ${seo.origin}/sitemap.xml\n`);
  await writeFile(join(output, "_redirects"),
    paths.filter((path) => path !== "/").map((path) => `${path}  /${path.slice(1)}.html  200`).join("\n") +
    "\n/admin /index.html 200\n/admin/* /index.html 200\n/* /404.html 404\n");
} finally {
  await server.close();
}
