import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  Flower2,
  Gem,
  Heart,
  Instagram,
  Layers3,
  Mail,
  MapPin,
  Phone,
  Scissors,
  Sparkles,
  Star,
} from "lucide-react";
import { ordered } from "../lib/data";
import {
  External,
  Picture,
  WaIcon,
  hours,
  money,
  safeUrl,
  useStudio,
  type Row,
} from "./context";
import { listingName } from "../seo";
import { MediaGrid } from "./Portfolio";
const serviceIcons = [Sparkles, Scissors, Flower2, Gem];
function Categories() {
  const { content, t, field } = useStudio();
  return (
    <section className="np-section np-wrap">
      <div className="np-section-heading">
        <div>
          <p className="np-eyebrow">
            {t("The beauty catalogue", "सौंदर्य सेवा सूची")}
          </p>
          <h2>{t("Explore Our Services", "हमारी सेवाएँ देखें")}</h2>
        </div>
        <Link className="np-textlink" to="/services">
          {t("View all services", "सभी सेवाएँ देखें")}
        </Link>
      </div>
      <div className="np-category-grid">
        {content.service_categories.map((c, i) => {
          const Icon = serviceIcons[i % 4];
          return (
            <Link className="np-category" key={c.id} to={"/services/" + c.slug}>
              <div
                className="np-catphoto"
                style={{ backgroundPosition: (100 * (i % 4)) / 3 + "% center" }}
              >
                {c.cover_media_id && <Picture id={c.cover_media_id} alt="" />}
              </div>
              <div className="np-catcopy">
                <Icon size={20} />
                <h3>{field(c, "name")}</h3>
                <span>
                  {
                    content.services.filter((r) => r.category_id === c.id)
                      .length
                  }{" "}
                  {t("services", "सेवाएँ")}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
function Owner({ standalone = false }: { standalone?: boolean }) {
  const { s, t, field, wa } = useStudio();
  const Heading = standalone ? "h1" : "h2";
  return (
    <section className="np-owner">
      <div className="np-section np-wrap np-split">
        <div className="np-owner-photo">
          <Picture
            id={s.owner_media_id}
            fallback="/studio-portrait.jpg"
            alt={t("Studio portrait of ", "स्टूडियो चित्र · ") + s.owner_name}
          />
        </div>
        <div>
          <p className="np-eyebrow">{t("Meet the artist", "कलाकार से मिलें")}</p>
          <Heading>
            {standalone ? t("Meet ", "मिलें · ") + s.owner_name : t("The Artistry Behind Your Glow", "आपके निखार की कलाकार")}
          </Heading>
          {!standalone && <h3>{s.owner_name}</h3>}
          <span className="np-muted">
            {t("Owner & Makeup Artist", "संस्थापक और मेकअप आर्टिस्ट")}
          </span>
          <p>{field(s, "about")}</p>
          <p>{t("Google Maps listing", "Google Maps पर नाम")} · {listingName}</p>
          <p>
            {t(
              "With " +
                s.experience_years +
                " years of professional experience, " +
                s.owner_name +
                " brings a personal touch to each appointment at the studio, established in " +
                s.established_year +
                ".",
              s.experience_years +
                " वर्षों के पेशेवर अनुभव के साथ " +
                s.owner_name +
                " हर अपॉइंटमेंट में आपकी पसंद का ध्यान रखती हैं। स्टूडियो की स्थापना " +
                s.established_year +
                " में हुई थी।",
            )}
          </p>
          <External
            className="np-btn outline"
            href={wa(
              "I would like to discuss my beauty preferences with " +
                s.owner_name +
                ".",
              "मैं " +
                s.owner_name +
                " से अपनी सौंदर्य सेवाओं के बारे में बात करना चाहती हूँ।",
            )}
          >
            <WaIcon />
            {t("Connect with ", "बात करें · ") + s.owner_name}
          </External>
        </div>
      </div>
    </section>
  );
}
function Faq() {
  const { s, t, field, lang } = useStudio();
  const entries = [
    [t("Where is the studio located?", "स्टूडियो कहाँ है?"), field(s, "address")],
    [
      t("Who is the owner?", "स्टूडियो की मालिक कौन हैं?"),
      t(
        s.owner_name +
          " leads the studio with " +
          s.experience_years +
          " years of professional experience.",
        s.owner_name +
          " स्टूडियो की मालिक हैं और उनके पास " +
          s.experience_years +
          " वर्षों का पेशेवर अनुभव है।",
      ),
    ],
    [
      t("When was the studio established?", "स्टूडियो कब शुरू हुआ?"),
      String(s.established_year),
    ],
    [
      t("What are your opening hours?", "स्टूडियो का समय क्या है?"),
      hours(s, lang) +
        ". " +
        t(
          "Please contact the studio about your preferred day.",
          "अपनी पसंद के दिन की उपलब्धता जानने के लिए संपर्क करें।",
        ),
    ],
    [
      t("Do you offer bridal makeup?", "क्या ब्राइडल मेकअप उपलब्ध है?"),
      t(
        "Yes. Ask about bridal makeup, hairstyling, mehendi and occasion styling.",
        "हाँ। ब्राइडल मेकअप, हेयरस्टाइलिंग, मेहंदी और शृंगार के बारे में पूछें।",
      ),
    ],
    [
      t("Do you provide doorstep services?", "क्या घर पर सेवाएँ मिलती हैं?"),
      t(
        "On-location makeup is available for bridal bookings only. Contact us to discuss your venue.",
        "केवल ब्राइडल बुकिंग के लिए विवाह स्थल पर मेकअप उपलब्ध है। अपने स्थल की जानकारी साझा करें।",
      ),
    ],
    [
      t("Are makeup trials available?", "क्या मेकअप ट्रायल उपलब्ध है?"),
      t(
        "Paid makeup trials are available. Contact the studio for trial pricing and dates.",
        "सशुल्क मेकअप ट्रायल उपलब्ध हैं। शुल्क और तारीखों के लिए संपर्क करें।",
      ),
    ],
    [
      t("How can I check service prices?", "सेवा की कीमत कैसे जानें?"),
      t(
        "Find a service in the catalogue and use its inquiry button for the current price.",
        "सेवा सूची में अपनी सेवा चुनें और पूछताछ बटन से कीमत जानें।",
      ),
    ],
    [
      t("Can I request a customised look?", "क्या अपनी पसंद का लुक बनवा सकती हूँ?"),
      t(
        "Yes. Share your outfit, occasion and inspiration with the artist.",
        "हाँ। अपने परिधान, अवसर और पसंद का लुक कलाकार के साथ साझा करें।",
      ),
    ],
    [
      t("How do I book an appointment?", "अपॉइंटमेंट कैसे बुक करें?"),
      t(
        "Send a WhatsApp inquiry directly or use the appointment form. The studio will confirm availability.",
        "WhatsApp पर सीधे संदेश भेजें या अपॉइंटमेंट फ़ॉर्म भरें। स्टूडियो उपलब्धता की पुष्टि करेगा।",
      ),
    ],
    [
      t("Do you provide services for men?", "क्या पुरुषों के लिए सेवाएँ उपलब्ध हैं?"),
      t(
        "The studio specialises in beauty services for women.",
        "स्टूडियो महिलाओं के लिए सौंदर्य सेवाएँ प्रदान करता है।",
      ),
    ],
    [
      t(
        "Can I book a complete bridal package?",
        "क्या पूरा ब्राइडल पैकेज बुक कर सकती हूँ?",
      ),
      t(
        "Share your wedding events and preferred looks for a personalised bridal quote.",
        "पसंद के अनुसार ब्राइडल पैकेज की कीमत जानने के लिए अपने कार्यक्रम और लुक साझा करें।",
      ),
    ],
  ];
  return (
    <section className="np-section np-wrap np-faq">
      <div>
        <p className="np-eyebrow">
          {t("Studio information", "स्टूडियो की जानकारी")}
        </p>
        <h2>{t("Frequently Asked Questions", "अक्सर पूछे जाने वाले सवाल")}</h2>
      </div>
      <div>
        {entries.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <ChevronDown size={16} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
export function Home() {
  const { content, s, t, field } = useStudio();
  const tagline = field(s, "tagline");
  const at = Math.max(tagline.indexOf(","), tagline.indexOf("，"));
  const featured = s.featured_visible
    ? ordered(content, "featured").slice(0, s.featured_limit)
    : [];
  const stats = [
    [
      Award,
      String(s.experience_years) + " " + t("Years", "वर्ष"),
      t("Professional experience", "पेशेवर अनुभव"),
    ],
    [
      CalendarDays,
      t("Since ", "स्थापना ") + s.established_year,
      t("Established beauty studio", "स्थापित ब्यूटी स्टूडियो"),
    ],
    [
      Layers3,
      content.services.length + " " + t("Services", "सेवाएँ"),
      t("Across our beauty catalogue", "हमारी सौंदर्य सेवा सूची"),
    ],
    [
      Heart,
      t("Bridal Specialists", "ब्राइडल विशेषज्ञ"),
      t("Personalised bridal looks", "आपकी पसंद का ब्राइडल लुक"),
    ],
  ] as const;
  return (
    <>
      <section className="np-hero">
        <div className="np-hero-photo">
          <Picture
            id={s.hero_media_id}
            fallback="/bridal-editorial.jpg"
            alt={
              s.hero_media_id
                ? t("Studio feature photograph", "स्टूडियो का प्रमुख चित्र")
                : t(
                    "Illustrative bridal editorial portrait",
                    "ब्राइडल शैली का सांकेतिक चित्र",
                  )
            }
            priority
          />
        </div>
        <div className="np-wrap np-herogrid">
          <div className="np-herotext">
            <p className="np-eyebrow">
              <span className="np-goldline" />
              {t(
                "Professional beauty & bridal studio",
                "पेशेवर ब्यूटी और ब्राइडल स्टूडियो",
              )}
            </p>
            <h1>
              {at < 0 ? (
                tagline
              ) : (
                <>
                  {tagline.slice(0, at + 1)}
                  <em>{tagline.slice(at + 1).trim()}</em>
                </>
              )}
            </h1>
            <p className="np-herodesc">
              {t(
                "Discover personalised beauty and timeless bridal artistry with " +
                  s.owner_name +
                  ", bringing " +
                  s.experience_years +
                  " years of experience to your most beautiful moments.",
                s.owner_name +
                  " के " +
                  s.experience_years +
                  " वर्षों के अनुभव के साथ अपने खास पलों के लिए पाएँ व्यक्तिगत सौंदर्य सेवाएँ और मनपसंद ब्राइडल शृंगार।",
              )}
            </p>
            <div className="np-actions">
              <Link className="np-btn rose" to="/booking">
                <CalendarDays size={17} />
                {t("Book Appointment", "अपॉइंटमेंट बुक करें")}
              </Link>
              <Link className="np-btn ghost" to="/gallery">
                <Camera size={17} />
                {t("Explore Our Work", "हमारा काम देखें")}
              </Link>
            </div>
            <Link className="np-discover" to="/services">
              {t("Discover Our Services", "हमारी सेवाएँ जानें")}
              <ChevronDown size={15} />
            </Link>
          </div>
        </div>
      </section>
      <section
        className="np-stats"
        aria-label={t("About the studio", "स्टूडियो के बारे में")}
      >
        <div className="np-wrap">
          {stats.map(([Icon, num, label]) => (
            <div key={label}>
              <Icon size={25} strokeWidth={1.3} />
              <span>
                <strong>{num}</strong>
                <small>{label}</small>
              </span>
            </div>
          ))}
        </div>
      </section>
      <Categories />
      {featured.length > 0 && (
        <section className="np-section np-wrap">
          <p className="np-eyebrow">{t("The portfolio", "हमारा पोर्टफोलियो")}</p>
          <h2>{t("Featured Studio Work", "स्टूडियो के खास लुक")}</h2>
          <MediaGrid items={featured} />
        </section>
      )}
      <Owner />
      <section className="np-bridalband np-wrap">
        <div>
          <p className="np-eyebrow">
            {t("The Nikhar bridal experience", "निखार का ब्राइडल अनुभव")}
          </p>
          <h2>
            {t("For Your Most Beautiful Beginning", "आपकी खूबसूरत शुरुआत के लिए")}
          </h2>
          <p>
            {t(
              "Plan your wedding look, from the first makeup trial to the finishing touches at your venue.",
              "पहले मेकअप ट्रायल से विवाह स्थल के अंतिम शृंगार तक अपना ब्राइडल लुक तय करें।",
            )}
          </p>
        </div>
        <Link className="np-btn ghost" to="/bridal">
          {t("Explore Bridal Services", "ब्राइडल सेवाएँ देखें")}
        </Link>
      </section>
      {content.testimonials.length > 0 && (
        <section className="np-wrap np-section">
          <h2>{t("Client Experiences", "ग्राहकों के अनुभव")}</h2>
          <div className="np-cardgrid">
            {content.testimonials.map((r) => (
              <article key={r.id} className="np-panel">
                <Picture id={r.cover_media_id} alt={field(r, "name")} />
                <blockquote>“{field(r, "description")}”</blockquote>
                <strong>{field(r, "name")}</strong>
                <p>
                  {r.service_received} {r.review_date}
                </p>
                {r.rating && (
                  <p>
                    {r.rating}/5 <Star size={15} />
                  </p>
                )}
                <External href={safeUrl(r.source_url)}>
                  {t("Read the review", "समीक्षा पढ़ें")}
                </External>
              </article>
            ))}
          </div>
        </section>
      )}
      <Faq />
    </>
  );
}
export function About() {
  const { s, t } = useStudio();
  return (
    <>
      <Owner standalone />
      <section className="np-wrap np-section">
        <p className="np-eyebrow">{s.business_name}</p>
        <h2>{t("Why Choose Our Studio", "हमारे स्टूडियो की खासियत")}</h2>
        <div className="np-cardgrid">
          {[
            [
              t("Personalised styling", "पसंद के मुताबिक स्टाइलिंग"),
              t(
                "Discuss your occasion, outfit and preferences directly with the artist.",
                "अपने अवसर, कपड़े और पसंद के बारे में सीधे कलाकार से चर्चा करें।",
              ),
            ],
            [
              t("Bridal venue appointments", "विवाह स्थल पर अपॉइंटमेंट"),
              t(
                "Plan your makeup at your wedding venue, with paid trials available by inquiry.",
                "विवाह स्थल पर मेकअप और सशुल्क ट्रायल की जानकारी लें।",
              ),
            ],
            [
              t("Women’s beauty services", "महिलाओं की सौंदर्य सेवाएँ"),
              t(
                "Explore makeup, hair, skincare and finishing touches in one catalogue.",
                "एक ही सूची में मेकअप, हेयर, स्किन केयर और शृंगार की सेवाएँ देखें।",
              ),
            ],
          ].map(([h, p]) => (
            <article className="np-panel" key={h}>
              <h3>{h}</h3>
              <p>{p}</p>
            </article>
          ))}
        </div>
      </section>
      <Faq />
    </>
  );
}
export function Bridal() {
  const { content, s, t, field, wa, lang } = useStudio();
  const items = content.services.filter((r) =>
    /^(Bridal Makeup|HD Makeup|Airbrush Makeup|Engagement Makeup|Reception Makeup|Haldi & Mehendi Makeup|Bridal Hairstyle|Bridal Mehendi|Bridal Skin Prep|Pre-Bridal Package|Bridal Saree Draping|Bridal Jewellery Setting|Complete Bridal Accessory Setting)$/.test(
      r.name_en,
    ),
  );
  const custom = wa(
    "Please share a personalised bridal package quote for my wedding events.",
    "कृपया मेरी शादी के कार्यक्रमों के लिए मनपसंद ब्राइडल पैकेज की कीमत बताएँ।",
  );
  return (
    <>
      <section className="np-intro np-bridalintro">
        <div className="np-wrap">
          <p className="np-eyebrow">
            {t("The Nikhar bridal experience", "निखार का ब्राइडल अनुभव")}
          </p>
          <h1>
            {t("For Your Most Beautiful Beginning", "आपकी खूबसूरत शुरुआत के लिए")}
          </h1>
          <External className="np-btn rose" href={custom}>
            {t("Get Your Bridal Package Quote", "अपने ब्राइडल पैकेज की कीमत जानें")}
          </External>
        </div>
      </section>
      <section className="np-wrap np-section">
        <p className="np-eyebrow">{t("Bridal artistry", "ब्राइडल शृंगार")}</p>
        <h2>{t("Plan Your Wedding Looks", "अपनी शादी के लुक चुनें")}</h2>
        <div className="np-timeline">
          {[
            ["Pre-Bridal Preparation", "प्री-ब्राइडल तैयारी"],
            ["Haldi", "हल्दी"],
            ["Mehendi", "मेहंदी"],
            ["Engagement", "सगाई"],
            ["Wedding Day", "विवाह"],
            ["Reception", "रिसेप्शन"],
          ].map(([en, hi]) => (
            <span key={en}>{t(en, hi)}</span>
          ))}
        </div>
        <div className="np-pills">
          {items.map((r) => (
            <External
              key={r.id}
              href={wa(
                "I am interested in " +
                  r.name_en +
                  " for my wedding. Please share details.",
                "मेरी शादी के लिए " + field(r, "name") + " की जानकारी दें।",
              )}
            >
              {field(r, "name")}
            </External>
          ))}
        </div>
        {content.bridal_packages.length > 0 && (
          <>
            <h2>{t("Bridal Packages", "ब्राइडल पैकेज")}</h2>
            <div className="np-cardgrid">
              {content.bridal_packages.map((p) => (
                <Package key={p.id} row={p} />
              ))}
            </div>
          </>
        )}
        <div className="np-callout">
          <div>
            <h2>
              {t(
                "Your Wedding. Your Look. Your Personalised Package.",
                "आपकी शादी। आपका लुक। आपकी पसंद का पैकेज।",
              )}
            </h2>
            <p>
              {t(
                "Share your wedding events, makeup preferences and hairstyling plans with " +
                  s.business_name +
                  ".",
                "अपनी शादी के कार्यक्रम, मेकअप की पसंद और हेयरस्टाइल " +
                  s.business_name +
                  " के साथ साझा करें।",
              )}
            </p>
          </div>
          <External className="np-btn primary" href={custom}>
            <WaIcon />
            {t("Request a quote", "कीमत पूछें")}
          </External>
        </div>
        <div className="np-cardgrid">
          <article className="np-panel">
            <MapPin />
            <h3>
              {t("Bridal Beauty at Your Venue", "विवाह स्थल पर ब्राइडल शृंगार")}
            </h3>
            <p>
              {t(
                "On-location makeup is available for bridal bookings only. Ask about your venue and travel arrangements.",
                "केवल ब्राइडल बुकिंग के लिए विवाह स्थल पर मेकअप उपलब्ध है। अपने स्थल और यात्रा व्यवस्था के बारे में पूछें।",
              )}
            </p>
            <External
              className="np-textlink"
              href={wa(
                "I would like to inquire about bridal makeup at my wedding venue. Please share your availability, travel arrangements and pricing.",
                "मेरे विवाह स्थल पर ब्राइडल मेकअप के लिए उपलब्धता, यात्रा व्यवस्था और कीमत बताएँ।",
              )}
            >
              {t("Discuss Your Bridal Venue", "अपने विवाह स्थल पर चर्चा करें")}
            </External>
          </article>
          <article className="np-panel">
            <Sparkles />
            <h3>
              {t("Find Your Perfect Bridal Look", "अपना पसंदीदा ब्राइडल लुक पाएँ")}
            </h3>
            <p>
              {t(
                "Paid makeup trials are available. Trial charges are available on inquiry.",
                "सशुल्क मेकअप ट्रायल उपलब्ध हैं। ट्रायल शुल्क जानने के लिए पूछें।",
              )}
            </p>
            <External
              className="np-textlink"
              href={wa(
                "I am interested in booking a paid makeup trial. Please share the available dates, trial charges and details.",
                "मैं सशुल्क मेकअप ट्रायल चाहती हूँ। कृपया उपलब्ध तारीखें और शुल्क बताएँ।",
              )}
            >
              {t("Book a Makeup Trial", "मेकअप ट्रायल बुक करें")}
            </External>
          </article>
        </div>
      </section>
    </>
  );
}
function Package({ row: p }: { row: Row }) {
  const { t, field, lang, wa } = useStudio();
  const list = (key: string) =>
    ((lang === "hi" && p[key + "_hi"]?.length ? p[key + "_hi"] : p[key]) ||
      []) as string[];
  return (
    <article className="np-panel">
      <Picture id={p.cover_media_id} alt={field(p, "name")} />
      <h3>{field(p, "name")}</h3>
      <p>{field(p, "description")}</p>
      <ul>
        {list("inclusions").map((v, i) => (
          <li key={i}>{v}</li>
        ))}
      </ul>
      {list("addons").length > 0 && (
        <p>
          {t("Optional services", "वैकल्पिक सेवाएँ")} · {list("addons").join(", ")}
        </p>
      )}
      <b>{money(p, lang)}</b>
      <p>
        <External
          className="np-textlink"
          href={wa(
            "Please share availability and details for " + p.name_en + ".",
            "कृपया " + field(p, "name") + " की उपलब्धता और जानकारी बताएँ।",
          )}
        >
          {t("Inquire about this package", "इस पैकेज के बारे में पूछें")}
        </External>
      </p>
    </article>
  );
}
export function Contact() {
  const { s, t, field, lang, general } = useStudio();
  const [copied, setCopied] = useState("");
  const address = field(s, "address");
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(t("Address copied.", "पता कॉपी किया गया।"));
    } catch {
      setCopied(
        t("Select the address above to copy it.", "ऊपर दिया पता चुनकर कॉपी करें।"),
      );
    }
  }
  return (
    <>
      <section className="np-intro">
        <div className="np-wrap">
          <p className="np-eyebrow">
            {t("Contact the studio", "स्टूडियो से संपर्क करें")}
          </p>
          <h1>
            {t("Let’s Create Your Perfect Look", "आइए आपका पसंदीदा लुक बनाएँ")}
          </h1>
        </div>
      </section>
      <section className="np-section np-wrap np-contact">
        <article className="np-panel">
          <MapPin />
          <h2>{s.business_name}</h2>
          <p>{s.owner_name}</p>
          <p>{t("Google Maps listing", "Google Maps पर नाम")} · {listingName}</p>
          <address>{address}</address>
          <p>
            <Clock3 size={16} /> {hours(s, lang)}{" "}
            {s.weekly_off && " · " + t("Closed ", "अवकाश ") + s.weekly_off}
          </p>
          <div className="np-actions">
            <External className="np-btn primary" href={safeUrl(s.maps_url)}>
              <MapPin size={17} />
              {t("Get Directions", "दिशा-निर्देश देखें")}
            </External>
            <button className="np-btn outline" onClick={copy}>
              <Copy size={16} />
              {t("Copy Address", "पता कॉपी करें")}
            </button>
          </div>
          <small role="status">{copied}</small>
          <Picture
            id={s.studio_media_id}
            alt={t("Studio interior", "स्टूडियो का अंदरूनी दृश्य")}
          />
        </article>
        <article className="np-panel">
          <h2>{t("Get in touch", "संपर्क करें")}</h2>
          <div className="np-contactlinks">
            <a href={"tel:+" + String(s.phone).replace(/\D/g, "")}>
              <Phone />+{String(s.phone).replace(/\D/g, "")}
            </a>
            {s.email && (
              <a href={"mailto:" + s.email}>
                <Mail />
                {s.email}
              </a>
            )}
            <External href={safeUrl(s.instagram_url, true)}>
              <Instagram />
              {t("Follow on Instagram", "Instagram पर फ़ॉलो करें")}
            </External>
            <External href={general}>
              <WaIcon />
              {t("Chat on WhatsApp", "WhatsApp पर बात करें")}
            </External>
            <Link to="/booking">
              <CalendarDays />
              {t("Appointment form", "अपॉइंटमेंट फ़ॉर्म")}
            </Link>
          </div>
        </article>
      </section>
    </>
  );
}
export function Privacy() {
  const { s, t } = useStudio();
  return (
    <section className="np-wrap np-section np-reading">
      <p className="np-eyebrow">{s.business_name}</p>
      <h1>{t("Privacy Information", "गोपनीयता की जानकारी")}</h1>
      <h2>{t("Appointment inquiries", "अपॉइंटमेंट पूछताछ")}</h2>
      <p>
        {t(
          "Booking details stay in this form until you continue to WhatsApp. WhatsApp then opens a draft for you to review and send. This website does not save your appointment details.",
          "WhatsApp पर आगे बढ़ने तक अपॉइंटमेंट की जानकारी इस फ़ॉर्म में रहती है। फिर WhatsApp पर संदेश का मसौदा खुलता है, जिसे आप देखकर भेज सकती हैं। वेबसाइट आपकी अपॉइंटमेंट की जानकारी सहेजती नहीं है।",
        )}
      </p>
      <h2>{t("Language and external services", "भाषा और बाहरी सेवाएँ")}</h2>
      <p>
        {t(
          "This device remembers your language preference. Uploaded portfolio files are delivered through our storage provider. Instagram posts and Reels embedded in the portfolio load from Instagram, which may receive information about your visit under its privacy policy. WhatsApp and Google Maps handle visits to their services under their own privacy policies.",
          "यह डिवाइस आपकी भाषा पसंद याद रखता है। अपलोड की गई पोर्टफोलियो फ़ाइलें हमारे स्टोरेज प्रदाता से मिलती हैं। पोर्टफोलियो में एम्बेड किए गए Instagram पोस्ट और Reels, Instagram से लोड होते हैं; उसकी गोपनीयता नीति के अनुसार उसे आपकी विज़िट की जानकारी मिल सकती है। WhatsApp और Google Maps पर उनकी अपनी गोपनीयता नीतियाँ लागू होती हैं।",
        )}
      </p>
      <p>
        {t(
          "For a privacy question, contact the studio.",
          "गोपनीयता संबंधी सवाल के लिए स्टूडियो से संपर्क करें।",
        )}{" "}
        <Link to="/contact">{t("Contact", "संपर्क")}</Link>
      </p>
    </section>
  );
}
export function NotFound() {
  const { t } = useStudio();
  return (
    <section className="np-wrap np-section">
      <h1>{t("Page not found", "पृष्ठ नहीं मिला")}</h1>
      <Link className="np-btn primary" to="/">
        {t("Return home", "मुखपृष्ठ पर जाएँ")}
      </Link>
    </section>
  );
}
