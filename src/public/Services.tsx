import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronDown, Search, X } from "lucide-react";
import {
  External,
  WaIcon,
  hours,
  localToday,
  money,
  useStudio,
  whatsapp,
  type Row,
} from "./context";
const subgroups: Record<string, string> = {
  "Beauty packages": "ब्यूटी पैकेज",
  "Body care": "बॉडी केयर",
  "Clean-ups & skin care": "क्लीन-अप और स्किन केयर",
  Draping: "ड्रेपिंग",
  Facials: "फेशियल",
  "Hair care & treatments": "बालों की देखभाल और ट्रीटमेंट",
  "Hair colour": "हेयर कलर",
  "Haircuts & styling": "हेयरकट और स्टाइलिंग",
  "Hands & feet": "हाथ-पैरों की देखभाल",
  "Lashes & accessories": "लैशेज़ और एक्सेसरीज़",
  Makeup: "मेकअप",
  Mehendi: "मेहंदी",
  Nails: "नेल केयर",
  "Occasion hairstyles": "समारोह के हेयरस्टाइल",
  "Occasion styling": "समारोह की स्टाइलिंग",
  "Threading & brows": "थ्रेडिंग और आइब्रो",
  Waxing: "वैक्सिंग",
};
const occasions = [
  ["Wedding", "विवाह"],
  ["Engagement", "सगाई"],
  ["Reception", "रिसेप्शन"],
  ["Haldi", "हल्दी"],
  ["Mehendi", "मेहंदी"],
  ["Party", "पार्टी"],
  ["Photoshoot", "फोटोशूट"],
  ["Personal Beauty Appointment", "व्यक्तिगत सौंदर्य सेवा"],
  ["Other", "अन्य"],
];
export function Directory() {
  const { category } = useParams();
  return <Catalogue key={category || "all"} category={category} />;
}
function Catalogue({ category }: { category?: string }) {
  const { content, t, field, lang, wa } = useStudio();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("");
  const cat = content.service_categories.find((c) => c.slug === category);
  const rows = content.services.filter(
    (r) => !category || r.category_id === cat?.id,
  );
  const groups = Array.from(
    new Set(rows.map((r) => String(r.subcategory || ""))),
  );
  const q = search
    .toLocaleLowerCase()
    .trim()
    .replace(/दुल्हन|wedding/g, "bridal")
    .replace(/हिना/g, "मेहंदी");
  const visible = rows.filter(
    (r) =>
      (!group || r.subcategory === group) &&
      [r.name_en, r.name_hi, r.description_en, r.description_hi, r.subcategory]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase()
        .includes(q),
  );
  const custom =
    category === "makeup"
      ? t("Discuss Your Custom Look", "अपने मनपसंद लुक पर चर्चा करें")
      : category === "hair"
        ? t("Discuss Your Hairstyle", "हेयरस्टाइल पर चर्चा करें")
        : t("Discuss Your Beauty Preferences", "अपनी पसंद पर चर्चा करें");
  return (
    <>
      <section className="np-intro">
        <div className="np-wrap">
          <p className="np-eyebrow">
            {t("The beauty catalogue", "सौंदर्य सेवा सूची")}
          </p>
          <h1>{cat ? field(cat, "name") : t("Our Services", "हमारी सेवाएँ")}</h1>
          <p>
            {t(
              "Find your service and ask the studio about current pricing and available appointments.",
              "अपनी पसंद की सेवा चुनें और कीमत व अपॉइंटमेंट की उपलब्धता के बारे में पूछें।",
            )}
          </p>
        </div>
      </section>
      <section className="np-wrap np-section">
        <nav
          className="np-tabs"
          aria-label={t("Service categories", "सेवा श्रेणियाँ")}
        >
          <Link to="/services" aria-current={!category ? "page" : undefined}>
            {t("All services", "सभी सेवाएँ")}
          </Link>
          {content.service_categories.map((c) => (
            <Link
              key={c.id}
              aria-current={c.id === cat?.id ? "page" : undefined}
              to={"/services/" + c.slug}
            >
              {field(c, "name")}
            </Link>
          ))}
        </nav>
        <div className="np-filters">
          <label className="np-search">
            <Search size={19} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                "Search services in English or Hindi",
                "अंग्रेज़ी या हिंदी में सेवा खोजें",
              )}
              aria-label={t("Search services", "सेवा खोजें")}
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label={t("Clear search", "खोज हटाएँ")}
              >
                <X size={17} />
              </button>
            )}
          </label>
          <label>
            <span className="np-sr">{t("Subcategory", "उपश्रेणी")}</span>
            <select value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">{t("All subcategories", "सभी उपश्रेणियाँ")}</option>
              {groups.filter(Boolean).map((g) => (
                <option key={g} value={g}>
                  {t(g, subgroups[g] || g)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p role="status" className="np-muted">
          {visible.length} {t("services", "सेवाएँ")}
        </p>
        {groups.map((g) => {
          const subset = visible.filter((r) => (r.subcategory || "") === g);
          return (
            subset.length > 0 && (
              <details
                className="np-group"
                open={
                  !!q ||
                  !!category ||
                  !!group ||
                  groups.length === 1 ||
                  g === groups[0]
                }
                key={g}
              >
                <summary>
                  {t(g || "Services", subgroups[g] || g || "सेवाएँ")}{" "}
                  <span>
                    {subset.length} <ChevronDown size={15} />
                  </span>
                </summary>
                {subset.map((r) => (
                  <div className="np-servicerow" key={r.id}>
                    <div>
                      <b>{field(r, "name")}</b>
                      {field(r, "description") && (
                        <p>{field(r, "description")}</p>
                      )}
                    </div>
                    <span>{money(r, lang)}</span>
                    <External
                      className="np-inline"
                      href={wa(
                        "I am interested in " +
                          r.name_en +
                          ". Please share pricing and available appointment slots.",
                        "मुझे " +
                          field(r, "name") +
                          " सेवा में रुचि है। कृपया कीमत और उपलब्ध समय बताएँ।",
                      )}
                    >
                      <WaIcon />
                      {t("Inquire", "पूछें")}
                    </External>
                  </div>
                ))}
              </details>
            )
          );
        })}
        {!visible.length && (
          <div className="np-empty">
            <h2>{t("No matching services", "कोई सेवा नहीं मिली")}</h2>
            <button
              className="np-btn outline"
              onClick={() => {
                setSearch("");
                setGroup("");
              }}
            >
              {t("Reset filters", "फ़िल्टर हटाएँ")}
            </button>
          </div>
        )}
        <div className="np-callout">
          <div>
            <h2>{t("Have a look in mind?", "कोई खास लुक पसंद है?")}</h2>
            <p>
              {t(
                "Share your outfit, occasion and inspiration with us.",
                "अपने कपड़े, अवसर और पसंद का लुक हमारे साथ साझा करें।",
              )}
            </p>
          </div>
          <External
            className="np-btn primary"
            href={wa(
              "I would like to discuss personalised " +
                (cat?.name_en || "beauty") +
                " services for my occasion.",
              "मैं अपने अवसर के लिए " +
                (cat ? field(cat, "name") : "सौंदर्य") +
                " सेवाओं पर सलाह चाहती हूँ।",
            )}
          >
            {custom}
          </External>
        </div>
      </section>
    </>
  );
}
export function Booking() {
  const { content, s, t, lang, field, general } = useStudio();
  const [category, setCategory] = useState("");
  const [serviceText, setServiceText] = useState("");
  const [occasion, setOccasion] = useState("");
  const [venue, setVenue] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const services = useMemo(
    () =>
      content.services.filter((r) => !category || r.category_id === category),
    [content.services, category],
  );
  const selected = services.find((r) =>
    [r.name_en, r.name_hi].includes(serviceText),
  );
  const bridal = Boolean(
    selected &&
    content.service_categories.some(
      (c) => c.id === selected.category_id && c.slug === "makeup",
    ) &&
    (occasion === "Wedding" || /bridal/i.test(selected.name_en)),
  );
  const activeVenue = venue && bridal;
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const entries = Object.fromEntries(
      new FormData(e.currentTarget).entries(),
    ) as Record<string, string>;
    const err: Record<string, string> = {};
    const required = t("Please complete this field.", "कृपया यह जानकारी भरें।");
    if (!entries.name?.trim()) err.name = required;
    if (
      !/^(?:(?:\+?91)?[6-9]\d{9})$/.test(
        (entries.mobile || "").replace(/[\s-]/g, ""),
      )
    )
      err.mobile = t(
        "Enter a valid Indian mobile number.",
        "कृपया सही भारतीय मोबाइल नंबर भरें।",
      );
    if (!category) err.category = required;
    if (!selected)
      err.service = t(
        "Choose a service from the listed options.",
        "सूची से एक सेवा चुनें।",
      );
    if (!occasion) err.occasion = required;
    if (!entries.date || entries.date < localToday())
      err.date = t(
        "Choose today or a future date.",
        "आज या उसके बाद की तारीख चुनें।",
      );
    if (
      entries.time &&
      !activeVenue &&
      (entries.time < String(s.opens_at).slice(0, 5) ||
        entries.time > String(s.closes_at).slice(0, 5))
    )
      err.time = t(
        "Choose a time during studio hours.",
        "स्टूडियो के खुलने के समय में से समय चुनें।",
      );
    if (activeVenue && !entries.venueAddress?.trim())
      err.venueAddress = required;
    setErrors(err);
    if (Object.keys(err).length) {
      (
        e.currentTarget.elements.namedItem(Object.keys(err)[0]) as HTMLElement
      )?.focus();
      return;
    }
    const cat = content.service_categories.find((c) => c.id === category);
    const format = (en: string, hi: string, v: string) => t(en, hi) + ": " + v;
    const lines = [
      t("Hello ", "नमस्ते ") + s.business_name + "!",
      t(
        "I would like to request an appointment.",
        "मैं अपॉइंटमेंट का अनुरोध करना चाहती हूँ।",
      ),
      format("Customer name", "नाम", entries.name),
      format("Mobile number", "मोबाइल नंबर", entries.mobile),
      format("Service category", "सेवा श्रेणी", field(cat, "name")),
      format("Selected service", "चुनी गई सेवा", field(selected, "name")),
      format(
        "Occasion",
        "अवसर",
        t(occasion, occasions.find((o) => o[0] === occasion)?.[1] || occasion),
      ),
      format("Preferred date", "पसंदीदा तारीख", entries.date),
      entries.time && format("Preferred time", "पसंदीदा समय", entries.time),
      format(
        "Appointment type",
        "अपॉइंटमेंट का स्थान",
        activeVenue ? t("Bridal venue", "विवाह स्थल") : t("Studio", "स्टूडियो"),
      ),
      activeVenue &&
        format("Venue address", "विवाह स्थल का पता", entries.venueAddress),
      bridal &&
        format(
          "Paid makeup trial",
          "सशुल्क मेकअप ट्रायल",
          entries.trial
            ? t("Requested", "चाहिए")
            : t("Not requested", "नहीं चाहिए"),
        ),
      entries.notes?.trim() &&
        format("Additional requirements", "अन्य आवश्यकताएँ", entries.notes),
      format("Communication language", "बातचीत की भाषा", entries.preferred),
      t(
        "Please confirm availability and final pricing. Thank you!",
        "कृपया उपलब्धता और अंतिम कीमत की पुष्टि करें। धन्यवाद!",
      ),
    ];
    window.open(
      whatsapp(s.whatsapp, lines.filter(Boolean).join("\n")),
      "_blank",
      "noopener,noreferrer",
    );
  }
  function input(
    name: string,
    en: string,
    hi: string,
    type = "text",
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) {
    return (
      <label>
        {t(en, hi)}
        <input
          name={name}
          type={type}
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? name + "-err" : undefined}
          {...props}
        />
        <FieldError name={name} errors={errors} />
      </label>
    );
  }
  return (
    <>
      <section className="np-intro np-dark">
        <div className="np-wrap">
          <p className="np-eyebrow">{t("Appointments", "अपॉइंटमेंट")}</p>
          <h1>{t("Book Your Studio Visit", "अपनी अपॉइंटमेंट बुक करें")}</h1>
          <p>
            {t(
              "Send your preferences to the studio through WhatsApp.",
              "WhatsApp के ज़रिए अपनी पसंद और तारीख स्टूडियो को भेजें।",
            )}
          </p>
        </div>
      </section>
      <section className="np-wrap np-section np-booklayout">
        <aside className="np-booknote">
          <h2>{t("Prefer to chat?", "सीधे बात करें?")}</h2>
          <p>
            {t(
              "Ask about a look, service or date before completing the form.",
              "फ़ॉर्म भरने से पहले लुक, सेवा या तारीख के बारे में पूछें।",
            )}
          </p>
          <External className="np-btn outline" href={general}>
            <WaIcon />
            {t("Chat on WhatsApp", "WhatsApp पर बात करें")}
          </External>
          <hr />
          <p>
            {hours(s, lang)} · {t("India time", "भारतीय समय")}
          </p>
        </aside>
        <form className="np-form" onSubmit={submit} noValidate>
          <h2>{t("Appointment inquiry", "अपॉइंटमेंट पूछताछ")}</h2>
          <div className="np-formgrid">
            {input("name", "Full name", "पूरा नाम", "text", {
              required: true,
              autoComplete: "name",
              maxLength: 100,
            })}
            {input("mobile", "Mobile number", "मोबाइल नंबर", "tel", {
              required: true,
              autoComplete: "tel",
              maxLength: 18,
            })}
            <label>
              {t("Service category", "सेवा श्रेणी")}
              <select
                required
                name="category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setServiceText("");
                }}
                aria-invalid={!!errors.category}
              >
                <option value="">{t("Choose a category", "श्रेणी चुनें")}</option>
                {content.service_categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {field(c, "name")}
                  </option>
                ))}
              </select>
              <FieldError name="category" errors={errors} />
            </label>
            <label>
              {t("Specific service", "पसंदीदा सेवा")}
              <input
                name="service"
                required
                list="np-service-options"
                value={serviceText}
                onChange={(e) => setServiceText(e.target.value)}
                placeholder={t("Type to find a service", "सेवा खोजने के लिए लिखें")}
                aria-invalid={!!errors.service}
              />
              <datalist id="np-service-options">
                {services.map((r) => (
                  <option key={r.id} value={field(r, "name")} />
                ))}
              </datalist>
              <FieldError name="service" errors={errors} />
            </label>
            <label>
              {t("Occasion", "अवसर")}
              <select
                required
                name="occasion"
                aria-label={t("Occasion", "अवसर")}
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                aria-invalid={!!errors.occasion}
              >
                <option value="">{t("Choose an occasion", "अवसर चुनें")}</option>
                {occasions.map(([en, hi]) => (
                  <option key={en} value={en}>
                    {t(en, hi)}
                  </option>
                ))}
              </select>
              <FieldError name="occasion" errors={errors} />
            </label>
            {input("date", "Preferred date", "पसंदीदा तारीख", "date", {
              required: true,
              min: localToday(),
            })}
            {input(
              "time",
              "Preferred time (optional)",
              "पसंदीदा समय (वैकल्पिक)",
              "time",
              activeVenue
                ? {}
                : {
                    min: String(s.opens_at).slice(0, 5),
                    max: String(s.closes_at).slice(0, 5),
                  },
            )}
            <label>
              {t("Appointment location", "अपॉइंटमेंट का स्थान")}
              <select
                aria-label={t("Appointment location", "अपॉइंटमेंट का स्थान")}
                value={activeVenue ? "venue" : "studio"}
                onChange={(e) => setVenue(e.target.value === "venue")}
              >
                <option value="studio">
                  {t("Studio appointment", "स्टूडियो अपॉइंटमेंट")}
                </option>
                {bridal && (
                  <option value="venue">
                    {t("Bridal venue", "विवाह स्थल")}
                  </option>
                )}
              </select>
            </label>
            {activeVenue &&
              input(
                "venueAddress",
                "Venue address",
                "विवाह स्थल का पता",
                "text",
                { required: true, maxLength: 400 },
              )}
            <label>
              {t("Preferred communication language", "बातचीत की पसंदीदा भाषा")}
              <select
                name="preferred"
                defaultValue={lang === "hi" ? "हिंदी" : "English"}
              >
                <option>English</option>
                <option>हिंदी</option>
              </select>
            </label>
            {bridal && (
              <label className="np-check">
                <input name="trial" type="checkbox" />
                {t(
                  "I would like a paid makeup trial.",
                  "मैं सशुल्क मेकअप ट्रायल चाहती हूँ।",
                )}
              </label>
            )}
            <label className="np-wide">
              {t("Additional requirements (optional)", "अन्य आवश्यकताएँ (वैकल्पिक)")}
              <textarea name="notes" rows={3} maxLength={1000} />
            </label>
          </div>
          <p>
            {t(
              "Your appointment request is subject to confirmation by ",
              "आपके अपॉइंटमेंट की अंतिम पुष्टि ",
            )}
            {s.business_name}
            {t(".", " करेगा।")}
          </p>
          <button className="np-btn primary">
            <WaIcon />
            {t("Continue to WhatsApp", "WhatsApp पर आगे बढ़ें")}
          </button>
        </form>
      </section>
    </>
  );
}
function FieldError({
  errors,
  name,
}: {
  errors: Record<string, string>;
  name: string;
}) {
  return errors[name] ? (
    <span id={name + "-err"} role="alert" className="np-error">
      {errors[name]}
    </span>
  ) : null;
}
