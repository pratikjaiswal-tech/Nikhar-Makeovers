import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { backend, refresh, type Content, type Row } from "../lib/data";
import { Field, Thumb, useDirty, useAction, exportRows } from "./ui";
type Control =
  | "text"
  | "textarea"
  | "number"
  | "checkbox"
  | "select"
  | "lines"
  | "cover"
  | "email"
  | "url"
  | "time"
  | "date";
type Spec = [string, string, Control?, string[]?];
const bilingual = (
  key: string,
  label: string,
  type: Control = "text",
): Spec[] => [
  [key + "_en", label + " · English", type],
  [key + "_hi", label + " · हिंदी", type],
];
const order: Spec = ["sort_order", "Display position", "number"],
  active: Spec = ["is_active", "Visible on website", "checkbox"],
  featured: Spec = ["is_featured", "Featured", "checkbox"],
  cover: Spec = ["cover_media_id", "Cover photograph", "cover"];
const pricing: Spec[] = [
  [
    "pricing_type",
    "Pricing mode",
    "select",
    ["inquiry", "fixed", "starting", "range", "quote"],
  ],
  ["price", "Price (₹)", "number"],
  ["minimum_price", "Minimum price (₹)", "number"],
  ["maximum_price", "Maximum price (₹)", "number"],
];
const names = bilingual("name", "Name"),
  descriptions = bilingual("description", "Description", "textarea");
export const modules: Record<
  string,
  { table: string; title: string; fields: Spec[] }
> = {
  categories: {
    table: "media_categories",
    title: "Categories",
    fields: [
      ...names,
      ["slug", "URL slug"],
      ["media_type", "Media type", "select", ["photo", "video", "both"]],
      ...descriptions,
      cover,
      order,
      active,
      ["show_empty", "Show publicly when empty", "checkbox"],
    ],
  },
  services: {
    table: "services",
    title: "Services & pricing",
    fields: [
      ...names,
      ["category_id", "Service category", "select"],
      ["subcategory", "Subcategory"],
      ["subcategory_hi", "Subcategory · हिंदी"],
      ...descriptions,
      ...pricing,
      ["duration_minutes", "Duration (minutes)", "number"],
      order,
      featured,
      active,
    ],
  },
  "bridal-packages": {
    table: "bridal_packages",
    title: "Bridal packages",
    fields: [
      ...names,
      ...descriptions,
      ...pricing,
      ...bilingual(
        "inclusions",
        "Inclusions · one per line in display order",
        "lines",
      ),
      ...bilingual("addons", "Optional services · one per line", "lines"),
      cover,
      order,
      featured,
      active,
    ],
  },
  testimonials: {
    table: "testimonials",
    title: "Testimonials",
    fields: [
      ...bilingual("name", "Customer name"),
      ...bilingual("description", "Genuine review", "textarea"),
      ["service_received", "Service received"],
      ["rating", "Rating (1–5)", "number"],
      ["review_date", "Review date", "date"],
      ["source_url", "Review source", "url"],
      cover,
      order,
      active,
    ],
  },
  "website-settings": {
    table: "website_settings",
    title: "Website settings",
    fields: [
      ["business_name", "Business name"],
      ["owner_name", "Owner name"],
      ...bilingual("tagline", "Tagline"),
      ...bilingual("about", "Studio introduction", "textarea"),
      ["experience_years", "Years of professional experience", "number"],
      ["established_year", "Year established", "number"],
      ...bilingual("address", "Studio address"),
      ["phone", "Calling number"],
      ["whatsapp", "WhatsApp international digits"],
      ["instagram_url", "Official Instagram profile", "url"],
      ["email", "Public contact email", "email"],
      ["maps_url", "Google Maps location", "url"],
      ["opens_at", "Opens at", "time"],
      ["closes_at", "Closes at", "time"],
      ["weekly_off", "Weekly closing day (if confirmed)"],
      ["logo_media_id", "Logo", "cover"],
      ["hero_media_id", "Homepage hero", "cover"],
      ["owner_media_id", "Owner photograph", "cover"],
      ["studio_media_id", "Studio interior", "cover"],
      ["featured_visible", "Show homepage highlights", "checkbox"],
      ["featured_limit", "Maximum homepage highlights", "number"],
    ],
  },
};
const includesFields = new Set(["inclusions", "addons"]);
function column(key: string) {
  return includesFields.has(key.replace(/_en$/, ""))
    ? key.replace(/_en$/, "")
    : key;
}
function Editor({
  module,
  c,
  row,
  done,
}: {
  module: string;
  c: Content;
  row: Row;
  done: () => void;
}) {
  const { fields, table } = modules[module];
  const defaults = Object.fromEntries(
    fields.map(([raw, , type, options]) => {
      const k = column(raw);
      let v =
        row[k] ??
        (type === "checkbox"
          ? false
          : (options?.[0] ??
            (k === "sort_order"
              ? 1
              : k === "category_id"
                ? c.service_categories[0]?.id
                : "")));
      if (type === "lines") v = Array.isArray(v) ? v.join("\n") : v;
      if (type === "time") v = String(v).slice(0, 5);
      return [k, v];
    }),
  );
  const { register, handleSubmit, watch, reset, formState } = useForm<Row>({
      defaultValues: defaults,
    }),
    a = useAction();
  useDirty(formState.isDirty);
  const mode = watch("pricing_type");
  async function save(values: Row) {
    const payload: Row = {};
    fields.forEach(([raw, , type]) => {
      const key = column(raw),
        v = values[key];
      payload[key] =
        type === "lines"
          ? String(v || "")
              .split("\n")
              .map((x) => x.trim())
              .filter(Boolean)
          : type === "number"
            ? v === "" || v == null
              ? null
              : Number(v)
            : type === "checkbox"
              ? !!v
              : typeof v === "string"
                ? v.trim() || null
                : v;
    });
    if (mode) {
      if (!["fixed", "starting"].includes(mode)) payload.price = null;
      if (mode !== "range")
        payload.minimum_price = payload.maximum_price = null;
    }
    if (module === "categories")
      z.string()
        .regex(
          /^[a-z0-9]+(-[a-z0-9]+)*$/,
          "Use lowercase letters, digits and hyphens for the slug.",
        )
        .parse(payload.slug);
    if (module === "website-settings") {
      z.email().parse(payload.email);
      z.string()
        .regex(/^\+?\d{8,15}$/, "Check the calling number.")
        .parse(payload.phone);
      z.string()
        .regex(/^[1-9]\d{7,14}$/, "Use international digits for WhatsApp.")
        .parse(payload.whatsapp);
      z.string()
        .regex(
          /^https:\/\/(?:www\.)?instagram\.com\/[\w.]+\/?$/,
          "Use an Instagram profile URL.",
        )
        .parse(payload.instagram_url);
      if (payload.maps_url)
        z.string()
          .regex(
            /^https:\/\/(?:www\.google\.com\/maps(?:[/?]|$)|maps\.app\.goo\.gl\/)/,
            "Use a Google Maps URL.",
          )
          .parse(payload.maps_url);
    }
    const client = backend();
    let update = client.from(table).update(payload).eq("id", row.id);
    if (row.updated_at) update = update.eq("updated_at", row.updated_at);
    const result = await (row.id ? update : client.from(table).insert(payload))
      .select()
      .single();
    if (result.error)
      throw result.error.code === "PGRST116"
        ? Error("This record changed or was deleted. Cancel and reopen it.")
        : result.error;
    reset(values);
    await refresh();
    done();
  }
  const media = c.media_items.filter((m) => m.media_type === "photo");
  return (
    <section className="panel">
      <h2>
        {module === "website-settings"
          ? "Public business details"
          : (row.id ? "Edit " : "New ") +
            (row.name_en || modules[module].title.toLowerCase())}
      </h2>
      {module === "testimonials" && (
        <p>
          Publish only genuine reviews and client photographs you have
          permission to share.
        </p>
      )}
      <form onSubmit={handleSubmit((v) => void a.run(() => save(v)))}>
        <div className="form-grid">
          {fields.map(([raw, label, type = "text", options]) => {
            const k = column(raw);
            if (k === "price" && !["fixed", "starting"].includes(mode))
              return null;
            if (
              ["minimum_price", "maximum_price"].includes(k) &&
              mode !== "range"
            )
              return null;
            const required =
              [
                "business_name",
                "owner_name",
                "title_en",
                "name_en",
                "slug",
                "category_id",
                "whatsapp",
                "phone",
                "email",
                "instagram_url",
                "pricing_type",
                "sort_order",
                "price",
                "minimum_price",
                "maximum_price",
              ].includes(k) ||
              (module === "testimonials" && k === "description_en");
            if (type === "checkbox")
              return (
                <label key={k} className="check">
                  <input type="checkbox" {...register(k)} />
                  {label}
                </label>
              );
            return (
              <Field key={k} label={label}>
                {type === "textarea" || type === "lines" ? (
                  <textarea
                    rows={type === "lines" ? 5 : 3}
                    required={required}
                    {...register(k)}
                  />
                ) : type === "cover" ? (
                  <>
                    <select {...register(k)}>
                      <option value="">No custom image</option>
                      {media.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title_en} · {m.status}
                        </option>
                      ))}
                    </select>
                    {watch(k) && (
                      <Thumb item={media.find((m) => m.id === watch(k))} />
                    )}
                  </>
                ) : type === "select" ? (
                  <select required={required} {...register(k)}>
                    {options
                      ? options.map((o) => <option key={o}>{o}</option>)
                      : c.service_categories.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name_en}
                          </option>
                        ))}
                  </select>
                ) : (
                  <input
                    required={required}
                    type={type}
                    min={type === "number" ? 0 : undefined}
                    step={
                      ["price", "minimum_price", "maximum_price"].includes(k)
                        ? ".01"
                        : undefined
                    }
                    {...register(k)}
                  />
                )}
              </Field>
            );
          })}
        </div>
        {fields.some((s) => s[2] === "cover") && (
          <p>
            Choose a published photograph for a public cover.{" "}
            <Link to="/admin/photos/new" target="_blank">
              Upload a photograph in another tab
            </Link>
          </p>
        )}
        {fields.some((s) => s[0] === "name_hi") && !watch("name_hi") && (
          <p className="muted">Untranslated fields use their English values.</p>
        )}
        {a.notice}
        <div className="toolbar">
          <button className="primary" disabled={a.busy}>
            Save changes
          </button>
          <button
            type="button"
            onClick={() => {
              reset(defaults);
              done();
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
export default function Records({ module, c }: { module: string; c: Content }) {
  const cfg = modules[module],
    [edit, setEdit] = useState<Row | null>(null),
    [search, setSearch] = useState(""),
    [cat, setCat] = useState(""),
    [limit, setLimit] = useState(30),
    a = useAction();
  const rows = c[cfg.table],
    settings = module === "website-settings";
  const filtered = rows.filter(
    (r) =>
      [r.name_en, r.name_hi, r.subcategory]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!cat || r.category_id === cat),
  );
  return (
    <>
      <div className="page-head">
        <h1>{cfg.title}</h1>
        <div className="toolbar">
          <button onClick={() => exportRows(cfg.table, rows)}>
            Export {module === "services" ? "CSV" : "JSON"}
          </button>
          {!settings && !edit && (
            <button className="primary" onClick={() => setEdit({})}>
              Add new
            </button>
          )}
        </div>
      </div>
      {settings || edit ? (
        <Editor
          key={
            (edit?.id || "new") + String(settings ? rows[0]?.updated_at : "")
          }
          module={module}
          c={c}
          row={settings ? rows[0] : edit!}
          done={() => setEdit(null)}
        />
      ) : (
        <>
          <div className="toolbar">
            <input
              aria-label="Search records"
              placeholder="Search by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {module === "services" && (
              <select
                aria-label="Filter service category"
                value={cat}
                onChange={(e) => setCat(e.target.value)}
              >
                <option value="">All categories</option>
                {c.service_categories.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name_en}
                  </option>
                ))}
              </select>
            )}
            <span>{filtered.length} records</span>
          </div>
          {a.notice}
          <div className="records">
            {filtered.slice(0, limit).map((r) => (
              <article key={r.id}>
                <div>
                  <strong>{r.name_en}</strong>
                  <small>
                    {r.name_hi || "English only"} ·{" "}
                    {r.is_active ? "Active" : "Hidden"}{" "}
                    {r.pricing_type ? "· " + r.pricing_type : ""}{" "}
                    {r.media_type ? "· " + r.media_type : ""} · Position{" "}
                    {r.sort_order}
                  </small>
                </div>
                <div className="toolbar">
                  <button onClick={() => setEdit(r)}>Edit</button>
                  {module === "categories" && (
                    <button
                      onClick={() =>
                        void a.run(async () => {
                          if (c.media_items.some((m) => m.category_id === r.id))
                            throw Error(
                              "Reassign the category’s media before deleting it.",
                            );
                          if (
                            !confirm("Permanently delete this empty category?")
                          )
                            return;
                          const q = await backend()
                            .from(cfg.table)
                            .delete()
                            .eq("id", r.id)
                            .select()
                            .single();
                          if (q.error) throw q.error;
                          await refresh();
                        }, "")
                      }
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {!filtered.length && <p className="panel">No records here yet.</p>}
          {filtered.length > limit && (
            <button onClick={() => setLimit(limit + 30)}>Load more</button>
          )}
        </>
      )}
    </>
  );
}
