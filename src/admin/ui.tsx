import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAsset, type Row, readable } from "../lib/data";
export function useAction() {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState(false);
  const lock = useRef(false);
  async function run(fn: () => Promise<void>, success = "Saved.") {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      await fn();
      setMessage(success);
    } catch (e) {
      setError(true);
      setMessage(readable(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return {
    busy,
    run,
    notice: message ? (
      <p
        className={error ? "notice error" : "notice"}
        role={error ? "alert" : "status"}
      >
        {message}
      </p>
    ) : null,
  };
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Thumb({ item }: { item?: Row }) {
  const q = useAsset(item, true, true);
  return q.data ? (
    <img
      className="thumb"
      src={q.data}
      alt={item?.alt_text_en || item?.title_en || ""}
    />
  ) : (
    <span className="thumb fallback">
      {item?.media_type === "video" ? "Video" : "Photo"}
    </span>
  );
}
export function useDirty(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const nav = (e: MouseEvent) => {
      const link = (e.target as Element)?.closest("a[href]");
      if (
        link &&
        !(e.metaKey || e.ctrlKey) &&
        !confirm("Leave and discard unsaved changes?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", nav, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", nav, true);
    };
  }, [dirty]);
}
export function download(name: string, body: string, mime: string) {
  const url = URL.createObjectURL(new Blob([body], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function exportRows(table: string, rows: Row[]) {
  if (table !== "services") {
    download(
      table + ".json",
      JSON.stringify(rows, null, 2),
      "application/json",
    );
    return;
  }
  const cols = Object.keys(rows[0] || { name_en: "" });
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  download(
    "services.csv",
    "\uFEFF" +
      [cols, ...rows.map((r) => cols.map((k) => r[k]))]
        .map((line) => line.map(cell).join(","))
        .join("\r\n"),
    "text/csv;charset=utf-8",
  );
}
export function Preview({ item, onClose }: { item: Row; onClose: () => void }) {
  const q = useAsset(item, false, true),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={onClose}>
      <button autoFocus onClick={() => ref.current?.close()}>
        Close preview
      </button>
      <h2>{item.title_en}</h2>
      {item.source_type === "instagram" ? (
        <a href={item.instagram_url} target="_blank" rel="noreferrer">
          Open original Instagram post
        </a>
      ) : q.data ? (
        item.media_type === "video" ? (
          <video src={q.data} controls playsInline />
        ) : (
          <img src={q.data} alt={item.alt_text_en || item.title_en} />
        )
      ) : (
        <p>{q.isError ? "Preview unavailable." : "Loading preview…"}</p>
      )}
      <p>{item.caption_en || item.description_en}</p>
    </dialog>
  );
}
