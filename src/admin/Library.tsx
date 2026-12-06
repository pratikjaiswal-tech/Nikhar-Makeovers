import { useState } from "react";
import { Link } from "react-router-dom";
import { backend, ordered, refresh, type Content, type Row } from "../lib/data";
import { Thumb, Preview, exportRows, useAction } from "./ui";
export default function Library({
  kind,
  c,
}: {
  kind: "photo" | "video";
  c: Content;
}) {
  const path = "/admin/" + (kind === "photo" ? "photos" : "videos"),
    list = ordered(c, kind),
    cats = c.media_categories.filter((r) =>
      [kind, "both"].includes(r.media_type),
    );
  const [search, setSearch] = useState(""),
    [cat, setCat] = useState(""),
    [status, setStatus] = useState(""),
    [featured, setFeatured] = useState(false),
    [day, setDay] = useState(""),
    [limit, setLimit] = useState(24),
    [grid, setGrid] = useState(true);
  const [sel, setSel] = useState<string[]>([]),
    [dest, setDest] = useState(""),
    [preview, setPreview] = useState<Row>(),
    a = useAction();
  const shown = list.filter(
    (r) =>
      (!cat || r.category_id === cat) &&
      (!status || r.status === status) &&
      (!featured || r.is_featured) &&
      (!day || r.created_at.slice(0, 10) === day) &&
      [r.title_en, r.title_hi]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  async function change(ids: string[], values: Row, ask = false) {
    if (
      ask &&
      !confirm("Apply this change to " + ids.length + " selected item(s)?")
    )
      return;
    const r = await backend()
      .from("media_items")
      .update(values)
      .in("id", ids)
      .select("id");
    if (r.error) throw r.error;
    if (r.data.length !== ids.length)
      throw Error("Some items changed. Reload before retrying.");
    setSel([]);
    await refresh();
  }
  async function remove(r: Row) {
    const used = c.media_categories
      .concat(
        c.bridal_packages,
        c.service_categories,
        c.website_settings,
        c.testimonials,
        c.media_items,
      )
      .some((row) =>
        Object.entries(row).some(
          ([key, v]) => key.endsWith("media_id") && v === r.id,
        ),
      );
    if (used)
      throw Error(
        "This item is a cover or website asset. Replace its references before deleting it.",
      );
    if (
      !confirm(
        "Permanently delete “" +
          r.title_en +
          "”" +
          (r.is_featured ? " (featured)" : "") +
          "? Archiving keeps a recoverable copy.",
      )
    )
      return;
    const q = await backend()
      .from("media_items")
      .delete()
      .eq("id", r.id)
      .eq("updated_at", r.updated_at)
      .select()
      .single();
    if (q.error) throw q.error;
    void backend().functions.invoke("cleanup-media",{body:{}}).catch(()=>{ /* The database queue retains pending removals for retry. */ });
    setSel(sel.filter((id) => id !== r.id));
    await refresh();
  }
  return (
    <>
      <div className="page-head">
        <h1>{kind === "photo" ? "Photographs" : "Videos"}</h1>
        <Link className="primary" to={path + "/new"}>
          Add {kind === "photo" ? "photographs" : "videos"}
        </Link>
      </div>
      <section className="panel">
        <div className="toolbar">
          <input
            aria-label="Search media titles"
            placeholder="Search titles"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filter category"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
          >
            <option value="">All categories</option>
            {cats.map((r) => (
              <option value={r.id} key={r.id}>
                {r.name_en}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter publication"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All statuses</option>
            {["draft", "published", "archived"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Upload date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
          <label>
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />{" "}
            Featured only
          </label>
        </div>
        <div className="toolbar">
          <button onClick={() => setGrid(!grid)}>
            {grid ? "List view" : "Grid view"}
          </button>
          <button onClick={() => exportRows(kind, list)}>
            Export metadata
          </button>
          <button
            onClick={() => setSel(shown.slice(0, limit).map((r) => r.id))}
          >
            Select visible
          </button>
          <button onClick={() => setSel([])}>Clear selection</button>
        </div>
        {sel.length > 0 && (
          <div className="toolbar">
            <strong>{sel.length} selected</strong>
            {[
              ["Publish", { status: "published" }],
              ["Unpublish", { status: "draft" }],
              ["Feature", { is_featured: true }],
              ["Archive", { status: "archived" }],
            ].map(([label, v]) => (
              <button
                key={String(label)}
                disabled={a.busy}
                onClick={() =>
                  void a.run(() => change(sel, v as Row, true), "")
                }
              >
                {String(label)}
              </button>
            ))}
            <select
              aria-label="Move selected to category"
              value={dest}
              onChange={(e) => setDest(e.target.value)}
            >
              <option value="">Move to category…</option>
              {cats.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name_en}
                </option>
              ))}
            </select>
            <button
              disabled={!dest || a.busy}
              onClick={() =>
                void a.run(() => change(sel, { category_id: dest }, true), "")
              }
            >
              Move selected
            </button>
          </div>
        )}
      </section>
      {a.notice}
      {!shown.length && (
        <p className="panel">
          No matching {kind === "photo" ? "photographs" : "videos"}. Add media
          or adjust the filters.
        </p>
      )}
      <div className={grid ? "media-grid" : "media-list"}>
        {shown.slice(0, limit).map((r) => (
          <article key={r.id} className="panel media-card">
            <Thumb item={r} />
            <div>
              <label>
                <input
                  aria-label={"Select " + r.title_en}
                  type="checkbox"
                  checked={sel.includes(r.id)}
                  onChange={(e) =>
                    setSel(
                      e.target.checked
                        ? [...sel, r.id]
                        : sel.filter((id) => id !== r.id),
                    )
                  }
                />{" "}
                #{list.indexOf(r) + 1} · {r.status}{" "}
                {r.is_featured ? "· Featured" : ""}
              </label>
              <h3>{r.title_en}</h3>
              <p>
                {cats.find((c) => c.id === r.category_id)?.name_en} ·{" "}
                {new Date(r.created_at).toLocaleDateString()}{" "}
                {r.file_size_bytes
                  ? "· " + (r.file_size_bytes / 1048576).toFixed(1) + " MB"
                  : ""}
              </p>
              <div className="toolbar">
                <Link to={path + "/" + r.id + "/edit"}>Edit / replace</Link>
                <Link to={path + "/new?copy=" + r.id}>Copy metadata</Link>
                <button onClick={() => setPreview(r)}>Preview</button>
                {r.status==="published" && cats.some(c=>c.id===r.category_id&&c.is_active) && <Link target="_blank" to={(kind==="photo"?"/gallery":"/videos")+"?look="+r.id}>View on website</Link>}
                <button
                  disabled={a.busy}
                  onClick={() =>
                    void a.run(
                      () =>
                        change([r.id], {
                          status:
                            r.status === "published" ? "draft" : "published",
                        }),
                      "",
                    )
                  }
                >
                  {r.status === "published" ? "Unpublish" : "Publish"}
                </button>
                <button
                  disabled={a.busy}
                  onClick={() =>
                    void a.run(
                      () =>
                        change([r.id], {
                          status:
                            r.status === "archived" ? "draft" : "archived",
                        }),
                      "",
                    )
                  }
                >
                  {r.status === "archived" ? "Restore to draft" : "Archive"}
                </button>
                <button
                  disabled={a.busy}
                  onClick={() => void a.run(() => remove(r), "")}
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {shown.length > limit && (
        <button onClick={() => setLimit(limit + 24)}>Load more</button>
      )}
      {preview && (
        <Preview item={preview} onClose={() => setPreview(undefined)} />
      )}
    </>
  );
}
