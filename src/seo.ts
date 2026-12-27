import seo from "./data/seo.json";
import initial from "./data/initial.json";

export const siteOrigin = seo.origin;
export const listingName = seo.listingName;
export const noindexPaths = seo.noindex;
export const verifiedAddress = "Dharmat Road, Fatehabad Chandrawatiganj, Badodia Panth, Madhya Pradesh 453551, India";
export const verifiedAddressHi = "धरमत रोड, फतेहाबाद चंद्रावतीगंज, बडोदिया पंथ, मध्य प्रदेश 453551, भारत";
export const verifiedMapsUrl = "https://maps.app.goo.gl/UcNDk2DRjF5jFU1V6";
export const seoRoutes = seo.routes as Record<string, { title: string; description: string }>;

export function publicSettings(settings: Record<string, any>) {
  // Recognise the previous seed address until the content migration is applied.
  return settings.address_en === "Dharmat Road, Near Hotel Sun Palace, Chandrawatiganj, Indore, Madhya Pradesh, India"
    ? { ...settings, address_en: verifiedAddress, address_hi: verifiedAddressHi, maps_url: verifiedMapsUrl }
    : settings;
}

export function routeSeo(pathname: string) {
  const path = pathname.replace(/\/$/, "") || "/";
  return { path, ...seoRoutes[path] };
}

export function businessSchema(settings: Record<string, any> = initial.website_settings[0]) {
  const s = publicSettings(settings);
  return {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: listingName,
    alternateName: s.business_name,
    url: siteOrigin,
    telephone: "+" + String(s.phone).replace(/\D/g, ""),
    address: s.address_en === verifiedAddress ? {
      "@type": "PostalAddress",
      streetAddress: "Dharmat Road, Fatehabad Chandrawatiganj",
      addressLocality: "Badodia Panth",
      addressRegion: "Madhya Pradesh",
      postalCode: "453551",
      addressCountry: "IN",
    } : s.address_en,
    sameAs: [s.instagram_url],
    hasMap: s.maps_url,
    employee: { "@type": "Person", name: s.owner_name, jobTitle: "Owner and Makeup Artist" },
    foundingDate: String(s.established_year),
  };
}
