import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Film,
  Instagram,
  Play,
  X,
  ZoomIn,
} from "lucide-react";
import { ordered, useAsset } from "../lib/data";
import { External, safeUrl, useStudio, WaIcon, type Row } from "./context";
type InstagramWindow = Window & {
  instgrm?: { Embeds: { process: () => void } };
};
let instagramEmbedScript: Promise<void> | undefined;
function InstagramEmbed({ url }: { url: string }) {
  useEffect(() => {
    const instagramWindow = window as InstagramWindow;
    if (instagramWindow.instgrm?.Embeds) {
      instagramWindow.instgrm.Embeds.process();
      return;
    }
    instagramEmbedScript ??= new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://www.instagram.com/embed.js";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Instagram embed failed to load"));
      document.body.appendChild(script);
    });
    void instagramEmbedScript
      .then(() => instagramWindow.instgrm?.Embeds.process())
      .catch(() => undefined);
  }, [url]);
  return (
    <blockquote
      className="instagram-media np-instagram-embed"
      data-instgrm-permalink={url}
      data-instgrm-version="14"
    >
      <a href={url} target="_blank" rel="noreferrer">
        View this post or Reel on Instagram
      </a>
    </blockquote>
  );
}
function MediaLinks({ item }: { item: Row }) {
  const { t, s, field, wa } = useStudio();
  const src = safeUrl(item.instagram_url, true);
  const name = field(item, "title");
  return (
    <div className="np-actions">
      <External
        className="np-inline"
        href={src || safeUrl(s.instagram_url, true)}
      >
        <Instagram size={16} />
        {t("View on Instagram", "Instagram पर देखें")}
      </External>
      <External
        className="np-inline"
        href={wa(
          "I liked " +
            name +
            ". Please share pricing and availability." +
            (src ? " " + src : ""),
          "मुझे " +
            name +
            " पसंद आया। कृपया कीमत और उपलब्धता बताएँ।" +
            (src ? " " + src : ""),
        )}
      >
        <WaIcon />
        {t("Inquire About This Look", "इस लुक के बारे में पूछें")}
      </External>
    </div>
  );
}
function MediaCard({ item, onOpen }: { item: Row; onOpen: () => void }) {
  const { content, t, field } = useStudio();
  const src = useAsset(item, true, false).data;
  const video = item.media_type === "video";
  const category = content.media_categories.find(
    (c) => c.id === item.category_id,
  );
  return (
    <article className="np-media-card">
      {item.source_type === "instagram" && safeUrl(item.instagram_url, true) ? (
        <InstagramEmbed url={safeUrl(item.instagram_url, true)!} />
      ) : <button
        type="button"
        onClick={onOpen}
        className={"np-media-photo " + (video ? "is-video" : "")}
        aria-label={t("View ", "देखें · ") + field(item, "title")}
      >
        {src ? (
          <img
            src={src}
            alt={field(item, "alt_text") || field(item, "title")}
            loading="lazy"
          />
        ) : video ? (
          <Film size={30} />
        ) : (
          <Camera size={30} />
        )}
        {video && (
          <span className="np-play">
            <Play size={22} />
          </span>
        )}
      </button>}
      <div className="np-media-copy">
        <small>{field(category, "name")}</small>
        <h3>{field(item, "title")}</h3>
        <p>{field(item, "caption") || field(item, "description")}</p>
        <MediaLinks item={item} />
      </div>
    </article>
  );
}
function Comparison({before,after,alt}:{before:Row,after:string,alt:string}){
  const original=useAsset(before,false,false),[amount,setAmount]=useState(50);
  const {t,field}=useStudio();
  if(!original.data)return <img src={after} alt={alt}/>;
  return <div className="np-compare"><div><img src={after} alt={alt}/><img src={original.data} alt={field(before,"alt_text")||field(before,"title")} style={{clipPath:"inset(0 "+(100-amount)+"% 0 0)"}}/></div><label>{t("Before and after","पहले और बाद में")}<input type="range" min="0" max="100" value={amount} onChange={e=>setAmount(+e.target.value)}/></label></div>;
}
function StableVideo({url}:{url:string}){
  const [source,setSource]=useState(url);
  return <video controls playsInline preload="metadata" src={source} onError={()=>{if(source!==url)setSource(url)}}/>;
}
function Viewer({
  items,
  index,
  change,
  close,
}: {
  items: Row[];
  index: number;
  change: (index: number) => void;
  close: () => void;
}) {
  const { t, field, content } = useStudio();
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | undefined>(undefined);
  const [zoom, setZoom] = useState(false);
  const item = items[index];
  const before=content.media_items.find(m=>m.id===item.before_media_id&&m.media_type==="photo");
  const playback = useAsset(item, false, false);
  const url = playback.data;
  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d?.close();
      document.body.style.overflow = prior;
    };
  }, []);
  useEffect(() => {
    setZoom(false);
  }, [index]);
  function move(by: number) {
    change((index + by + items.length) % items.length);
  }
  return (
    <dialog
      ref={dialog}
      className="np-viewer"
      aria-label={field(item, "title")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
    >
      <div className="np-viewtop">
        <span>
          {index + 1} / {items.length}
        </span>
        <button aria-label={t("Close viewer", "बंद करें")} onClick={close}>
          <X />
        </button>
      </div>
      <div
        className={"np-viewframe " + (zoom ? "zoom" : "")}
        onTouchStart={(e) => {
          touch.current = e.touches[0]?.clientX;
        }}
        onTouchEnd={(e) => {
          const delta =
            (e.changedTouches[0]?.clientX ?? 0) - (touch.current ?? 0);
          if (!zoom && Math.abs(delta) > 75) move(delta < 0 ? 1 : -1);
        }}
      >
        {item.source_type === "instagram" && safeUrl(item.instagram_url, true) ? (
          <InstagramEmbed url={safeUrl(item.instagram_url, true)!} />
        ) : url ? (
          item.media_type === "video" ? (
            <StableVideo key={item.id} url={url}/>
          ) : before ? <Comparison before={before} after={url} alt={field(item,"alt_text")||field(item,"title")}/> : (
            <img
              src={url}
              alt={field(item, "alt_text") || field(item, "title")}
            />
          )
        ) : (
          <p>
            {playback.isFetching
              ? t("Loading media…", "मीडिया लोड हो रहा है…")
              : t("This preview is unavailable.", "यह प्रीव्यू अभी उपलब्ध नहीं है।")}
          </p>
        )}
      </div>
      <div className="np-viewcontrols">
        <button
          onClick={() => move(-1)}
          aria-label={t("Previous", "पिछला")}
          disabled={items.length < 2}
        >
          <ChevronLeft />
        </button>
        {item.media_type === "photo" && (
          <button
            onClick={() => setZoom(!zoom)}
            aria-pressed={zoom}
            aria-label={t("Zoom image", "फोटो बड़ा करें")}
          >
            <ZoomIn />
          </button>
        )}
        <button
          onClick={() => move(1)}
          aria-label={t("Next", "अगला")}
          disabled={items.length < 2}
        >
          <ChevronRight />
        </button>
      </div>
      <h2>{field(item, "title")}</h2>
      <p>{field(item, "caption") || field(item, "description")}</p>
      <MediaLinks item={item} />
    </dialog>
  );
}
export function MediaGrid({ items }: { items: Row[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const { s } = useStudio();
  function open(item: Row, i: number) {
    if (item.media_type === "video" && !item.storage_path) {
      const url =
        safeUrl(item.instagram_url, true) || safeUrl(s.instagram_url, true);
      if (url) window.open(url, "_blank", "noopener,noreferrer");
    } else setIndex(i);
  }
  return (
    <>
      <div className="np-media-grid">
        {items.map((m, i) => (
          <MediaCard key={m.id} item={m} onOpen={() => open(m, i)} />
        ))}
      </div>
      {index !== null && items[index] && (
        <Viewer
          items={items}
          index={index}
          change={setIndex}
          close={() => setIndex(null)}
        />
      )}
    </>
  );
}
export function Portfolio({ type }: { type: "photo" | "video" }) {
  const [params,setParams]=useSearchParams();
  const { content, t, s, field } = useStudio();
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState(18);
  useEffect(() => {
    setCategory("");
    setLimit(18);
  }, [type]);
  const all = ordered(content, type);
  const linked=all.find(m=>m.id===params.get("look"));
  const cats = content.media_categories.filter(
    (c) =>
      [type, "both"].includes(c.media_type) &&
      (c.show_empty || all.some((m) => m.category_id === c.id)),
  );
  const selected = cats.find((c) => c.id === category);
  const items = (selected ? ordered(content, category) : all).filter(
    (m) => m.media_type === type,
  );
  return (
    <>
      <section className={"np-intro " + (type === "video" ? "np-dark" : "")}>
        <div className="np-wrap">
          <p className="np-eyebrow">{t("The portfolio", "हमारा पोर्टफोलियो")}</p>
          <h1>
            {type === "photo"
              ? t("The Art of Transformation", "रूपांतरण की कला")
              : t("Beauty in Motion", "चलचित्रों में खूबसूरती")}
          </h1>
          <p>
            {type === "photo"
              ? t(
                  "Explore looks, textures and finishing touches from the studio.",
                  "स्टूडियो के लुक, शैलियों और बारीकियों को देखें।",
                )
              : t(
                  "Discover the process behind the finished look.",
                  "अंतिम लुक तक पहुँचने का सफर देखें।",
                )}
          </p>
        </div>
      </section>
      <section className="np-section np-wrap">
        {linked&&<Viewer items={[linked]} index={0} change={()=>{}} close={()=>setParams({}, {replace:true})}/>}
        {cats.length > 0 && (
          <div className="np-tabs">
            <button onClick={() => setCategory("")} aria-pressed={!selected}>
              {t("All looks", "सभी लुक")}
            </button>
            {cats.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setCategory(c.id);
                  setLimit(18);
                }}
                aria-pressed={selected?.id === c.id}
              >
                {field(c, "name")}
              </button>
            ))}
          </div>
        )}
        {items.length ? (
          <MediaGrid items={items.slice(0, limit)} />
        ) : (
          <div className="np-empty">
            {type === "photo" ? <Camera size={32} /> : <Film size={32} />}
            <h2>
              {t("Explore our work on Instagram", "हमारा काम Instagram पर देखें")}
            </h2>
            <p>
              {t(
                "The studio’s latest looks are available on our official profile.",
                "हमारे नवीनतम लुक आधिकारिक प्रोफ़ाइल पर देखें।",
              )}
            </p>
          </div>
        )}
        {items.length > limit && (
          <button
            className="np-btn outline"
            onClick={() => setLimit(limit + 18)}
          >
            {t("Show more", "और देखें")}
          </button>
        )}
        <div className="np-center">
          <External
            className="np-btn primary"
            href={safeUrl(s.instagram_url, true)}
          >
            <Instagram size={17} />
            {t("Explore More on Instagram", "Instagram पर और देखें")}
          </External>
        </div>
      </section>
    </>
  );
}
