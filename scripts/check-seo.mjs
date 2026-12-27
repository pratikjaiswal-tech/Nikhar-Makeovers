import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const read = (path) => readFile(path, "utf8");
const seo = JSON.parse(await read("src/data/seo.json"));
const sitemap = await read("dist/sitemap.xml");
const robots = await read("dist/robots.txt");
assert(robots.includes("Sitemap: " + seo.origin + "/sitemap.xml"));
for (const [path, page] of Object.entries(seo.routes)) {
  const html = await read(path === "/" ? "dist/index.html" : "dist" + path + ".html");
  const canonical = seo.origin + path;
  assert(html.includes('rel="canonical" href="' + canonical + '"'), path + " canonical");
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, path + " H1");
  assert(html.includes('name="description"'), path + " description");
  const match = html.match(/<script id="business-schema" type="application\/ld\+json">(.*?)<\/script>/s);
  assert(match, path + " schema");
  const schema = JSON.parse(match[1]);
  assert.equal(schema["@type"], "BeautySalon");
  assert.equal(schema.name, seo.listingName);
  for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const href = match[1];
    if (!href.startsWith("/")) continue;
    const target = href.split(/[?#]/)[0] || "/";
    assert(target in seo.routes, path + " internal link " + href);
  }
  for (const match of html.matchAll(/<img\b[^>]*>/g))
    assert(/\balt=/.test(match[0]), path + " image alt");
  assert.equal(sitemap.includes("<loc>" + canonical + "</loc>"), !seo.noindex.includes(path));
  console.log(path + " · " + page.title);
}
