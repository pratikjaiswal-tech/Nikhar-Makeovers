import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { backend, refresh, type Content, type Row } from "../lib/data";
import { Field, Preview, useAction, useDirty } from "./ui";
import {
  inspect,
  photoFiles,
  videoInfo,
  sendBlob,
  imageLimit,
  videoLimit,
} from "./uploads";
type Kind = "photo" | "video";
type Entry = {
  key: string;
  meta: Row;
  file?: File;
  thumb?: File;
  url?: string;
  position: string;
  status: string;
  bytes: number;
  total: number;
  saved: boolean;
};
const instagram = z
  .string()
  .regex(
    /^https:\/\/(?:www\.)?instagram\.com\/(?:p|reel|reels)\/[A-Za-z0-9_-]+\/?$/,
    "Use an HTTPS Instagram post or Reel URL.",
  );
const fields = [
  ["title", "Title"],
  ["caption", "Caption"],
  ["description", "Description"],
  ["alt_text", "Alternative text"],
] as const;
function entry(kind: Kind, cat: string, old?: Row): Entry {
  return {
    key: crypto.randomUUID(),
    meta: old
      ? { ...old }
      : {
          media_type: kind,
          category_id: cat,
          title_en: "",
          source_type: "upload",
          status: "draft",
          is_featured: false,
        },
    position: "",
    status: "",
    bytes: 0,
    total: 0,
    saved: false,
  };
}
export default function MediaEditor({
  kind,
  c,
  old: loaded,
}: {
  kind: Kind;
  c: Content;
  old?: Row;
}) {
  const [old] = useState(loaded);
  const duplicateId = new URLSearchParams(useLocation().search).get("copy");
  const source = c.media_items.find(r => r.id === duplicateId && r.media_type === kind);
  const cats = c.media_categories.filter((v) =>
      [kind, "both"].includes(v.media_type),
    ),
    [category, setCategory] = useState(old?.category_id || source?.category_id || cats[0]?.id || "");
  const [items, setItems] = useState<Entry[]>(() => {
      const first=entry(kind,category,old);
      if(source&&!old){
        for(const [key] of fields)for(const lang of ["en","hi"])first.meta[key+"_"+lang]=source[key+"_"+lang];
        first.meta.instagram_url=source.instagram_url;
      }
      return [first];
    }),
    [selected, select] = useState(0),
    [dirty, setDirty] = useState(false),
    [preview, setPreview] = useState(false);
  const i = items[selected],
    block = useAction(),
    nav = useNavigate(),
    ctrl = useRef<AbortController | null>(null),
    urls = useRef<string[]>([]);
  useEffect(
    () => () => {
      ctrl.current?.abort();
      urls.current.forEach(URL.revokeObjectURL);
    },
    [],
  );
  useDirty(dirty);
  function patch(key: string, changes: Partial<Entry>) {
    setItems((list) =>
      list.map((x) => (x.key === key ? { ...x, ...changes } : x)),
    );
  }
  function meta(name: string, value: unknown) {
    setDirty(true);
    patch(i.key, { meta: { ...i.meta, [name]: value } });
  }
  async function pick(files: File[]) {
    if (!files.length) return;
    if (old && files.length !== 1) throw Error("Select one replacement file.");
    const additions: Entry[] = [];
    for (const file of files) {
      await inspect(file, kind);
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      const row = entry(kind, category, old);
      row.file = file;
      row.url = url;
      row.meta = old || (!i.file && items.length === 1 && additions.length === 0)
        ? { ...i.meta, title_en: i.meta.title_en || file.name.replace(/\.[^.]+$/, "") }
        : { ...row.meta, title_en: file.name.replace(/\.[^.]+$/, "") };
      row.meta.source_type = "upload";
      additions.push(row);
    }
    setDirty(true);
    if (old || (!i.file && items.length === 1)) {
      setItems(additions);
      select(0);
    } else {
      setItems([...items, ...additions]);
      select(items.length);
    }
  }
  async function save() {
    const controller = new AbortController();
    ctrl.current = controller;
    try {
      for (let index = 0; index < items.length; index++) {
        const x = items[index];
        if (x.saved) continue;
        select(index);
        const m = { ...x.meta },
          cat = m.category_id;
        try {
          if (!m.title_en?.trim() || !cat)
            throw Error("Add an English title and select a category.");
          if (m.instagram_url) instagram.parse(m.instagram_url);
          else m.instagram_url = null;
          if (m.source_type === "instagram" && !m.instagram_url)
            throw Error("Add an Instagram Reel or post link.");
          if (m.source_type === "upload" && !x.file && !m.storage_path)
            throw Error("Select a file before saving.");
          if (x.position && (!Number.isInteger(+x.position) || +x.position < 1))
            throw Error("Enter a positive display position.");
          patch(x.key, { status: "Preparing file…" });
          let thumbnail: Blob | undefined, body: Blob | undefined;
          if (x.file && m.source_type === "upload") {
            const mime = await inspect(x.file, kind);
            if (kind === "photo") {
              const p = await photoFiles(x.file);
              body = p.blob;
              thumbnail = p.thumb;
              m.width = p.width;
              m.height = p.height;
            } else {
              body = x.file.slice(0, x.file.size, mime);
              const v = await videoInfo(x.file);
              thumbnail = v.thumb;
              m.width = v.width ?? null;
              m.height = v.height ?? null;
              m.duration_seconds = v.duration_seconds ?? null;
            }
            m.mime_type = body.type;
            m.file_size_bytes = body.size;
            m.thumbnail_path = null;
          }
          if (m.source_type === "instagram") {
            m.storage_path = null;
            m.thumbnail_path = null;
            m.mime_type = null;
            m.file_size_bytes = null;
            m.duration_seconds = null;
            m.width = null;
            m.height = null;
          }
          const identity = (f?: File) =>
            f ? [f.name, f.lastModified, f.size].join(":") : x.key;
          const progress = (bytes: number, total: number) =>
            patch(x.key, { bytes, total, status: "Uploading" });
          if (body)
            m.storage_path = await sendBlob(
              body,
              kind === "photo" ? "gallery-images" : "portfolio-videos",
              kind === "photo" ? "photos" : "videos",
              cat,
              controller.signal,
              progress,
              identity(x.file),
            );
          if (x.thumb) thumbnail = (await photoFiles(x.thumb)).thumb;
          if (thumbnail)
            m.thumbnail_path = await sendBlob(
              thumbnail,
              "video-thumbnails",
              "thumbnails",
              cat,
              controller.signal,
              progress,
              identity(x.thumb || x.file),
            );
          if (controller.signal.aborted)
            throw Error("Upload paused. Retry when ready.");
          const r = await backend().rpc("save_media_once", {
            p_request: x.key,
            p_id: old?.id || null,
            p_version: old?.updated_at || null,
            p_data: m,
            p_position: x.position ? +x.position : null,
          });
          if (r.error) throw r.error;
          if(old&&(x.file||x.thumb||old.source_type!==m.source_type))void backend().functions.invoke("cleanup-media",{body:{}}).catch(()=>{ /* Pending files remain in the reconciliation queue. */ });
          patch(x.key, { saved: true, status: "Saved", bytes: 0, total: 0 });
        } catch (e) {
          patch(x.key, { status: "Needs attention" });
          throw e;
        }
      }
      setDirty(false);
      await refresh();
      nav("/admin/" + (kind === "photo" ? "photos" : "videos"));
    } finally {
      ctrl.current = null;
      await refresh();
    }
  }
  const accept =
    kind === "photo"
      ? "image/jpeg,image/png,image/webp"
      : "video/mp4,video/webm";
  return (
    <>
      <div className="page-head">
        <div>
          <Link to={"/admin/" + (kind === "photo" ? "photos" : "videos")}>
            Back to {kind} library
          </Link>
          <h1>
            {old
              ? "Edit " + kind
              : "Add " + (kind === "photo" ? "photographs" : "videos")}
          </h1>
        </div>
        {old && (
          <button onClick={() => setPreview(true)}>Preview saved item</button>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void block.run(save);
        }}
      >
        <fieldset disabled={block.busy}>
          <section className="panel">
            <Field label="Shared category">
              <select
                value={category}
                onChange={(e) => {
                  const id = e.target.value;
                  setCategory(id);
                  setDirty(true);
                  setItems(
                    items.map((x) => ({
                      ...x,
                      meta: { ...x.meta, category_id: id },
                    })),
                  );
                }}
              >
                {cats.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name_en}
                  </option>
                ))}
              </select>
            </Field>
            <Link to="/admin/categories">Manage or add categories</Link>
            <Field label={kind === "photo" ? "Photo source" : "Video source"}>
              <select
                value={i.meta.source_type || "upload"}
                onChange={(e) => meta("source_type", e.target.value)}
              >
                <option value="upload">
                  {kind === "photo" ? "Uploaded photo" : "Uploaded video"}
                </option>
                <option value="instagram">Instagram post or Reel</option>
              </select>
            </Field>
            {i.meta.source_type === "instagram" ? (
              <p className="muted">
                Add a public Instagram post or Reel URL in Media details. The
                embed is hosted by Instagram and links visitors to the original
                post.
              </p>
            ) : <div
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void block.run(() => pick([...e.dataTransfer.files]), "");
              }}
            >
              <strong>
                {kind === "photo" ? "JPEG, PNG or WebP" : "MP4 or WebM"} · up to{" "}
                {kind === "photo" ? imageLimit : videoLimit} MB per file
              </strong>
              <p>
                {kind === "photo"
                  ? "Photos are optimised to a maximum 3200 px."
                  : "For smaller files, export at 720p or 1080p using H.264 video and AAC audio. You can also link a Reel."}
              </p>
              <Field
                label={old ? "Replace file" : "Choose files or drop them here"}
              >
                <input
                  type="file"
                  multiple={!old}
                  accept={accept}
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    void block.run(() => pick(files), "");
                    e.target.value = "";
                  }}
                />
              </Field>
            </div>}
            {items.length > 1 && (
              <div className="toolbar">
                {items.map((x, n) => (
                  <button
                    type="button"
                    className={selected === n ? "active" : ""}
                    key={x.key}
                    onClick={() => select(n)}
                  >
                    {x.file?.name || "New item"} {x.status}
                  </button>
                ))}
              </div>
            )}
          </section>
          <section className="panel">
            <h2>Media details</h2>
            <fieldset disabled={i.saved}>
              {i.url &&
                i.meta.source_type === "upload" &&
                (kind === "video" ? (
                  <video
                    src={i.url}
                    controls
                    preload="metadata"
                    className="local-preview"
                  />
                ) : (
                  <img
                    className="local-preview"
                    src={i.url}
                    alt="Selected file preview"
                  />
                ))}
              {i.file && (
                <p>
                  {i.file.name} · {(i.file.size / 1048576).toFixed(2)} MB
                </p>
              )}
              <div className="form-grid">
                {fields.map(([key, label]) =>
                  ["en", "hi"].map((lang) => (
                    <Field
                      key={key + lang}
                      label={
                        label + " · " + (lang === "en" ? "English" : "हिंदी")
                      }
                    >
                      <input
                        value={i.meta[key + "_" + lang] || ""}
                        onChange={(e) => meta(key + "_" + lang, e.target.value)}
                      />
                    </Field>
                  )),
                )}
                <Field label="Item category">
                  <select
                    value={i.meta.category_id}
                    onChange={(e) => meta("category_id", e.target.value)}
                  >
                    {cats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_en}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Instagram post or Reel URL">
                  <input
                    type="url"
                    value={i.meta.instagram_url || ""}
                    onChange={(e) => meta("instagram_url", e.target.value)}
                  />
                </Field>
                <Field label="Global display position (blank preserves order)">
                  <input
                    type="number"
                    min="1"
                    value={i.position}
                    onChange={(e) => {
                      patch(i.key, { position: e.target.value });
                      setDirty(true);
                    }}
                  />
                </Field>
                <Field label="Publication">
                  <select
                    value={i.meta.status}
                    onChange={(e) => meta("status", e.target.value)}
                  >
                    {["draft", "published", "archived"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </Field>
                {kind==="photo"&&<Field label="Optional before photograph · same client, with permission">
                  <select value={i.meta.before_media_id||""} onChange={e=>meta("before_media_id",e.target.value||null)}>
                    <option value="">Comparison disabled</option>
                    {c.media_items.filter(m=>m.media_type==="photo"&&m.id!==old?.id).map(m=><option key={m.id} value={m.id}>{m.title_en} · {m.status}</option>)}
                  </select>
                </Field>}
                {kind === "video" && (
                  <Field label="Custom thumbnail">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        patch(i.key, { thumb: e.target.files?.[0] });
                        setDirty(true);
                      }}
                    />
                  </Field>
                )}
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={i.meta.is_featured}
                  onChange={(e) => meta("is_featured", e.target.checked)}
                />{" "}
                Featured
              </label>
              {!i.meta.title_hi && (
                <p className="muted">
                  Hindi readers will see the English title until a translation
                  is added.
                </p>
              )}
              {items.length > 1 && !old && (
                <button
                  type="button"
                  onClick={() => {
                    setItems(items.filter((x) => x.key !== i.key));
                    select(0);
                    setDirty(true);
                  }}
                >
                  Remove from batch
                </button>
              )}
            </fieldset>
          </section>
        </fieldset>
        {items
          .filter((x) => x.status)
          .map((x) => (
            <p role="status" key={x.key}>
              {x.meta.title_en} · {x.status}{" "}
              {x.total > 0 &&
                Math.round((x.bytes / x.total) * 100) +
                  "% · " +
                  (x.bytes / 1048576).toFixed(1) +
                  " MB"}
            </p>
          ))}
        {block.notice}
        <div className="toolbar">
          <button disabled={block.busy} className="primary">
            {block.busy
              ? "Saving…"
              : items.some((x) => x.status === "Needs attention")
                ? "Retry unsaved items"
                : "Save " + (items.length > 1 ? "items" : "item")}
          </button>
          {block.busy && (
            <button type="button" onClick={() => ctrl.current?.abort()}>
              Pause upload
            </button>
          )}
        </div>
      </form>
      {preview && old && (
        <Preview item={old} onClose={() => setPreview(false)} />
      )}
    </>
  );
}
