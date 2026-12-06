import { createContext, useContext } from "react";
import { useContent, useAsset } from "../lib/data";
export type Row = Record<string, any>;
export type Content = NonNullable<ReturnType<typeof useContent>["data"]>;
type Studio = {
  content: Content;
  s: Row;
  lang: "en" | "hi";
  setLang: (l: "en" | "hi") => void;
};
export const StudioContext = createContext<Studio | null>(null);
export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("Studio content is missing");
  const { lang, s } = ctx;
  const t = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const field = (row: Row | undefined, key: string) =>
    String(row?.[key + "_" + lang] || row?.[key + "_en"] || "");
  const message = (en: string, hi: string) =>
    t(
      "Hello " + s.business_name + "! " + en,
      "नमस्ते " + s.business_name + "! " + hi,
    );
  const wa = (en: string, hi: string) => whatsapp(s.whatsapp, message(en, hi));
  const general = wa(
    "I visited your website and would like to know more about your beauty services, pricing and appointment availability.",
    "मुझे आपकी सौंदर्य सेवाओं, कीमतों और अपॉइंटमेंट की उपलब्धता के बारे में जानना है।",
  );
  return { ...ctx, t, field, wa, general };
}
export function whatsapp(phone: string, text: string) {
  return (
    "https://wa.me/" +
    String(phone).replace(/\D/g, "") +
    "?text=" +
    encodeURIComponent(text)
  );
}
export function safeUrl(input: unknown, instagram = false) {
  try {
    const u = new URL(String(input));
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return undefined;
    if (
      instagram &&
      !["instagram.com", "www.instagram.com"].includes(u.hostname)
    )
      return undefined;
    return u.href;
  } catch {
    return undefined;
  }
}
export function money(row: Row, lang: "en" | "hi") {
  const n = (v: unknown) =>
    new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(v));
  switch (row.pricing_type) {
    case "fixed":
      return n(row.price);
    case "starting":
    case "starting_at":
      return lang === "hi"
        ? n(row.price ?? row.minimum_price) + " से शुरू"
        : "From " + n(row.price ?? row.minimum_price);
    case "range":
      return n(row.minimum_price) + " – " + n(row.maximum_price);
    default:
      return lang === "hi" ? "कीमत जानने के लिए संपर्क करें" : "Inquire for Pricing";
  }
}
export function hours(s: Row, lang: "en" | "hi") {
  const fmt = (value: string) => {
    if (!value) return "";
    const [hh, mm] = value.split(":").map(Number);
    return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
      hour: "numeric",
      minute: mm ? "2-digit" : undefined,
      timeZone: "UTC",
      hour12: true,
    }).format(Date.UTC(2000, 0, 1, hh, mm));
  };
  return [fmt(s.opens_at), fmt(s.closes_at)].filter(Boolean).join(" – ");
}
export function WaIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      aria-hidden="true"
    >
      <path d="M20.8 11.6a8.8 8.8 0 0 1-13.1 7.7L3 20.6l1.3-4.5a8.8 8.8 0 1 1 16.5-4.5Z" />
      <path
        d="M8.5 6.8c-.7-.1-1.3.7-1.2 1.6.1 2.7 3.8 6.8 6.8 7.3 1.2.2 2.2-.4 2.4-1.4l-2.5-1.4-1 1c-1.4-.7-2.4-1.8-3.3-3.2l.9-1.1-1.1-2.7Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}
export function External({
  href,
  children,
  className,
  title,
}: {
  href?: string;
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      title={title}
      aria-label={title}
    >
      {children}
    </a>
  ) : null;
}
export function usePicture(id?: string, thumbnail = false) {
  const { content } = useStudio();
  const item = content.media_items.find((m: Row) => m.id === id);
  return useAsset(item, thumbnail, false).data;
}
export function Picture({
  id,
  fallback,
  alt,
  className,
  priority = false,
}: {
  id?: string;
  fallback?: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const url = usePicture(id);
  return url || fallback ? (
    <img
      className={className}
      src={url || fallback}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  ) : null;
}
export function localToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
