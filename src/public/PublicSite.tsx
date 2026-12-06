import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import {
  CalendarDays,
  Clock3,
  Instagram,
  MapPin,
  Menu,
  Phone,
  X,
} from "lucide-react";
import { useContent } from "../lib/data";
import {
  External,
  Picture,
  StudioContext,
  WaIcon,
  hours,
  safeUrl,
  useStudio,
} from "./context";
import { Home, About, Bridal, Contact, Privacy, NotFound } from "./StudioPages";
import { Directory, Booking } from "./Services";
import { Portfolio } from "./Portfolio";
import "./public.css";
const navigation = [
  ["/", "Home", "मुखपृष्ठ"],
  ["/about", "About Us", "हमारे बारे में"],
  ["/services", "Services", "सेवाएँ"],
  ["/bridal", "Bridal", "ब्राइडल"],
  ["/gallery", "Gallery", "गैलरी"],
  ["/videos", "Videos", "वीडियो"],
  ["/contact", "Contact", "संपर्क"],
];
function Logo() {
  const { s } = useStudio();
  return (
    <Link to="/" className="np-logo" aria-label={s.business_name}>
      {s.logo_media_id ? (
        <Picture
          id={s.logo_media_id}
          alt={s.business_name}
          fallback="/brand.svg"
        />
      ) : s.business_name === "Nikhar Makeovers" ? (
        <img src="/brand.svg" alt={s.business_name} />
      ) : (
        <strong>{s.business_name}</strong>
      )}
    </Link>
  );
}
function Header() {
  const { s, t, lang, setLang, field } = useStudio();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    const d = ref.current;
    if (open) {
      d?.showModal();
      document.body.style.overflow = "hidden";
    } else {
      d?.close();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  const links = navigation.map(([path, en, hi]) => (
    <NavLink key={path} end={path === "/"} to={path}>
      {t(en, hi)}
    </NavLink>
  ));
  return (
    <>
      <a href="#np-main" className="np-skip">
        {t("Skip to content", "मुख्य सामग्री पर जाएँ")}
      </a>
      <div className="np-bar">
        <div className="np-wrap">
          <span>
            <MapPin size={14} />
            <a href={safeUrl(s.maps_url)} target="_blank" rel="noreferrer">
              {field(s, "address").split(",").slice(2, 4).join(",").trim() ||
                field(s, "address")}
            </a>
          </span>
          <span>
            <Clock3 size={14} />
            {hours(s, lang)}
          </span>
          <span className="np-phone">
            <Phone size={13} />
            <a href={"tel:+" + String(s.phone).replace(/\D/g, "")}>
              +{String(s.phone).replace(/\D/g, "")}
            </a>
          </span>
          <External href={safeUrl(s.instagram_url, true)} title="Instagram">
            <Instagram size={15} />
          </External>
        </div>
      </div>
      <header className="np-header">
        <div className="np-wrap">
          <Logo />
          <nav
            className="np-desktopnav"
            aria-label={t("Main navigation", "मुख्य नेविगेशन")}
          >
            {links}
          </nav>
          <button
            className="np-language"
            type="button"
            aria-label={t("Switch to Hindi", "Switch to English")}
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
          >
            <span className={lang === "en" ? "chosen" : ""}>EN</span> |{" "}
            <span className={lang === "hi" ? "chosen" : ""}>हिंदी</span>
          </button>
          <Link className="np-btn primary np-headbook" to="/booking">
            <CalendarDays size={16} />
            {t("Book Appointment", "अपॉइंटमेंट बुक करें")}
          </Link>
          <button
            className="np-menubtn"
            aria-label={t("Open menu", "मेनू खोलें")}
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
        </div>
      </header>
      <dialog
        className="np-drawer"
        ref={ref}
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
      >
        <div>
          <Logo />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("Close menu", "मेनू बंद करें")}
          >
            <X />
          </button>
        </div>
        <nav>
          {links}
          <Link className="np-btn primary" to="/booking">
            {t("Book Appointment", "अपॉइंटमेंट बुक करें")}
          </Link>
        </nav>
      </dialog>
    </>
  );
}
function Footer() {
  const { s, t, field, content, lang, general } = useStudio();
  return (
    <>
      <footer className="np-footer">
        <div className="np-wrap np-footgrid">
          <div>
            <Logo />
            <p>{field(s, "tagline")}</p>
            <span>
              {t(
                "Women’s beauty & bridal studio",
                "महिलाओं का ब्यूटी एवं ब्राइडल स्टूडियो",
              )}
            </span>
          </div>
          <div>
            <h3>{t("Explore", "जानें")}</h3>
            {navigation.slice(1).map(([p, en, hi]) => (
              <Link key={p} to={p}>
                {t(en, hi)}
              </Link>
            ))}
          </div>
          <div>
            <h3>{t("Services", "सेवाएँ")}</h3>
            {content.service_categories.map((c) => (
              <Link key={c.id} to={"/services/" + c.slug}>
                {field(c, "name")}
              </Link>
            ))}
            <Link to="/booking">
              {t("Appointment inquiry", "अपॉइंटमेंट पूछताछ")}
            </Link>
          </div>
          <div>
            <h3>{t("Visit the studio", "स्टूडियो आएँ")}</h3>
            <p>{field(s, "address")}</p>
            <p>{hours(s, lang)}</p>
            <External href={general}>WhatsApp</External>
            <External href={safeUrl(s.instagram_url, true)}>Instagram</External>
          </div>
        </div>
        <div className="np-wrap np-legal">
          <span>
            © {new Date().getFullYear()} {s.business_name}
          </span>
          <Link to="/privacy">{t("Privacy", "गोपनीयता")}</Link>
        </div>
      </footer>
      <aside
        className="np-social"
        aria-label={t("Social contact", "सोशल संपर्क")}
      >
        <External
          className="np-ig"
          href={safeUrl(s.instagram_url, true)}
          title="Instagram"
        >
          <Instagram />
        </External>
        <External className="np-whats" href={general} title="WhatsApp">
          <WaIcon />
        </External>
      </aside>
    </>
  );
}
function Metadata() {
  const { s, lang, t, field } = useStudio();
  const { pathname } = useLocation();
  useEffect(() => {
    const route = pathname.split("/")[1] || "";
    const titles: Record<string, string> = {
      "": t("Bridal Makeup & Beauty Parlour", "ब्राइडल मेकअप और ब्यूटी पार्लर"),
      about: t("Meet the artist", "कलाकार से मिलें"),
      services: t("Beauty services", "सौंदर्य सेवाएँ"),
      bridal: t("Bridal artistry", "ब्राइडल शृंगार"),
      gallery: t("Photography portfolio", "फोटो गैलरी"),
      videos: t("Beauty in Motion", "ब्यूटी वीडियो"),
      contact: t("Contact and location", "संपर्क और पता"),
      booking: t("Appointment inquiry", "अपॉइंटमेंट पूछताछ"),
      privacy: t("Privacy", "गोपनीयता"),
    };
    document.documentElement.lang = lang;
    document.title =
      (titles[route] || t("Page unavailable", "पृष्ठ उपलब्ध नहीं")) +
      " | " +
      s.business_name;
    const portrait = location.origin + "/studio-portrait.jpg";
    const meta = (key: string, value: string, attr = "name") => {
      let node = document.head.querySelector<HTMLMetaElement>(
        "meta[" + attr + '="' + key + '"]',
      );
      if (!node) {
        node = document.createElement("meta");
        node.setAttribute(attr, key);
        document.head.append(node);
      }
      node.content = value;
    };
    const description = (titles[route] || "") + " · " + field(s, "about");
    meta("description", description);
    meta("og:title", document.title, "property");
    meta("og:description", description, "property");
    meta("og:type", "website", "property");
    meta("og:image", portrait, "property");
    const script = document.createElement("script");
    script.type = "application/ld+json";
    const coords = safeUrl(s.maps_url)
      ? new URL(s.maps_url).searchParams
          .get("q")
          ?.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/)
      : null;
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BeautySalon",
      name: s.business_name,
      address: field(s, "address"),
      telephone: "+" + String(s.phone).replace(/\D/g, ""),
      email: s.email,
      founder: { "@type": "Person", name: s.owner_name },
      foundingDate: String(s.established_year),
      sameAs: [safeUrl(s.instagram_url, true)].filter(Boolean),
      geo: coords
        ? {
            "@type": "GeoCoordinates",
            latitude: Number(coords[1]),
            longitude: Number(coords[2]),
          }
        : undefined,
    });
    document.head.append(script);
    const origin = import.meta.env.VITE_SITE_ORIGIN;
    const canonical = origin ? document.createElement("link") : null;
    if (canonical) {
      canonical.rel = "canonical";
      canonical.href = new URL(pathname, origin).href;
      document.head.append(canonical);
    }
    return () => {
      script.remove();
      canonical?.remove();
    };
  }, [pathname, lang, s]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
export default function PublicSite() {
  const query = useContent("public");
  const [lang, setLanguage] = useState<"en" | "hi">(() => {
    try {
      return localStorage.getItem("nikhar-language") === "hi" ? "hi" : "en";
    } catch {
      return "en";
    }
  });
  function setLang(l: "en" | "hi") {
    setLanguage(l);
    try {
      localStorage.setItem("nikhar-language", l);
    } catch {
      /* Preference remains available for the current visit. */
    }
  }
  if (!query.data || !query.data.website_settings[0])
    return (
      <main className="np-public np-status" role="status">
        <img src="/brand.svg" alt="Nikhar Makeovers" />
        <p>
          {query.isPending
            ? lang === "hi"
              ? "स्टूडियो की जानकारी लोड हो रही है…"
              : "Loading the studio…"
            : lang === "hi"
              ? "स्टूडियो की जानकारी अभी उपलब्ध नहीं है।"
              : "Studio information is temporarily unavailable."}
        </p>
        {!query.isPending && (
          <button className="np-btn primary" onClick={() => query.refetch()}>
            {lang === "hi" ? "फिर प्रयास करें" : "Try again"}
          </button>
        )}
      </main>
    );
  return (
    <StudioContext.Provider
      value={{
        content: query.data,
        s: query.data.website_settings[0],
        lang,
        setLang,
      }}
    >
      <div className="np-public">
        <Metadata />
        <Header />
        <main id="np-main">
          <Routes>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="services/:category?" element={<Directory />} />
            <Route path="bridal" element={<Bridal />} />
            <Route path="gallery" element={<Portfolio type="photo" />} />
            <Route path="videos" element={<Portfolio type="video" />} />
            <Route path="booking" element={<Booking />} />
            <Route path="contact" element={<Contact />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </StudioContext.Provider>
  );
}
