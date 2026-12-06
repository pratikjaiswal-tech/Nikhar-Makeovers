import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Menu,
  PanelLeftClose,
  LayoutDashboard,
  Images,
  Film,
  Tags,
  ListOrdered,
  Scissors,
  Gem,
  Quote,
  Settings,
  History,
  UserRound,
  ExternalLink,
  LogOut,
  X,
} from "lucide-react";
import { backend, useContent, type Content, type Row } from "../lib/data";
import { Account, Login, logout, useAccess } from "./Auth";
import { Thumb, useAction } from "./ui";
import Library from "./Library";
import MediaEditor from "./MediaEditor";
import Ordering from "./Ordering";
import Records, { modules } from "./Records";
import "./studio.css";
const navigation = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["photos", "Photo management", Images],
  ["videos", "Video management", Film],
  ["categories", "Categories", Tags],
  ["display-order", "Display order", ListOrdered],
  ["services", "Services & pricing", Scissors],
  ["bridal-packages", "Bridal packages", Gem],
  ["testimonials", "Testimonials", Quote],
  ["website-settings", "Website settings", Settings],
  ["activity", "Activity log", History],
  ["account", "Account settings", UserRound],
] as const;
function Activity({ short = false }: { short?: boolean }) {
  const [page, setPage] = useState(0),
    size = short ? 5 : 30;
  const q = useQuery({
    queryKey: ["activity", page, size],
    queryFn: async () => {
      const r = await backend()
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id")
        .range(page * size, (page + 1) * size - 1);
      if (r.error) throw r.error;
      return r.data as Row[];
    },
  });
  return (
    <>
      {short ? <h2>Recent changes</h2> : <h1>Activity log</h1>}
      <div className="records">
        {q.isPending ? (
          <p>Loading activity…</p>
        ) : q.isError ? (
          <button onClick={() => q.refetch()}>Retry loading activity</button>
        ) : q.data?.length ? (
          q.data.map((r) => (
            <article key={r.id}>
              <div>
                <strong>
                  {r.action_type} ·{" "}
                  {r.item_label || r.entity_type.replaceAll("_", " ")}
                </strong>
                <small>
                  {new Date(r.created_at).toLocaleString()} · Administrator{" "}
                  {r.admin_user_id}
                </small>
              </div>
            </article>
          ))
        ) : (
          <p>No recorded changes.</p>
        )}
      </div>
      {!short && (
        <div className="toolbar">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <button
            disabled={q.data?.length !== size}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
function Dashboard({ c }: { c: Content }) {
  const [lastCount, setCount] = useState<number>(),
    a = useAction(),
    items = c.media_items,
    photos = items.filter((m) => m.media_type === "photo"),
    videos = items.filter((m) => m.media_type === "video");
  const stats = [
    ["Photographs", photos.length],
    ["Videos", videos.length],
    ["Published photos", photos.filter((m) => m.status === "published").length],
    ["Published videos", videos.filter((m) => m.status === "published").length],
    ["Draft media", items.filter((m) => m.status === "draft").length],
    ["Featured media", items.filter((m) => m.is_featured).length],
    ["Categories", c.media_categories.length],
    ["Enabled services", c.services.filter((s) => s.is_active).length],
    [
      "Active bridal packages",
      c.bridal_packages.filter((p) => p.is_active).length,
    ],
  ];
  return (
    <>
      <h1>Dashboard</h1>
      <div className="stat-grid">
        {stats.map(([label, n]) => (
          <div key={label}>
            <strong>{n}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <section className="panel">
        <h2>Quick actions</h2>
        <div className="toolbar">
          {[
            ["Upload new photograph", "photos/new"],
            ["Upload new video", "videos/new"],
            ["Add category", "categories"],
            ["Rearrange gallery", "display-order"],
            ["Update service price", "services"],
            ["Create bridal package", "bridal-packages"],
          ].map(([label, to]) => (
            <Link className="button" key={to} to={"/admin/" + to}>
              {label}
            </Link>
          ))}
          <Link to="/" target="_blank">
            Preview website
          </Link>
        </div>
      </section>
      <h2>Recently uploaded</h2>
      <div className="records">
        {[...items]
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .slice(0, 6)
          .map((m) => (
            <article key={m.id}>
              <Thumb item={m} />
              <div>
                <strong>{m.title_en}</strong>
                <small>
                  {
                    c.media_categories.find((cat) => cat.id === m.category_id)
                      ?.name_en
                  }{" "}
                  · {m.status} · {new Date(m.created_at).toLocaleDateString()}
                </small>
              </div>
              <Link
                to={
                  "/admin/" +
                  (m.media_type === "photo" ? "photos" : "videos") +
                  "/" +
                  m.id +
                  "/edit"
                }
              >
                Edit
              </Link>
            </article>
          ))}
        {!items.length && <p>Your uploaded portfolio will appear here.</p>}
      </div>
      <Activity short />
      <section className="panel">
        <h2>Storage maintenance</h2>
        <p>
          Remove replaced files and abandoned uploads older than 48 hours. Run
          again if a full batch of 100 is removed.
        </p>
        <button
          disabled={a.busy}
          onClick={() =>
            void a.run(async () => {
              const r = await backend().functions.invoke("cleanup-media", {
                body: {},
              });
              if (r.error) throw r.error;
              setCount(r.data.removed);
            }, "Storage checked.")
          }
        >
          Clean unused files
        </button>
        {a.notice}
        {lastCount !== undefined && (
          <p>{lastCount} unused files removed in the last batch.</p>
        )}
      </section>
    </>
  );
}
function EditRoute({ kind, c }: { kind: "photo" | "video"; c: Content }) {
  const { id } = useParams(),
    item = c.media_items.find((m) => m.id === id && m.media_type === kind);
  return id && !item ? (
    <p>Media item unavailable.</p>
  ) : (
    <MediaEditor key={id || kind} old={item} kind={kind} c={c} />
  );
}
function Workspace({ email }: { email: string }) {
  const q = useContent("admin"),
    [thin, setThin] = useState(false),
    [open, setOpen] = useState(false),
    modal = useRef<HTMLDialogElement>(null),
    a = useAction(),
    loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    if (open) modal.current?.showModal();
    else modal.current?.close();
  }, [open]);
  const links = (
    <>
      <span className="studio-brand">
        Nikhar <small>ADMIN STUDIO</small>
      </span>
      <nav aria-label="Studio navigation">
        {navigation.map(([slug, label, Icon]) => (
          <NavLink key={slug} title={label} to={"/admin/" + slug}>
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
        <Link to="/" target="_blank">
          <ExternalLink size={18} />
          <span>View website</span>
        </Link>
        <button onClick={() => void a.run(logout, "")}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </nav>
    </>
  );
  return (
    <div className={"studio workspace " + (thin ? "compact" : "")}>
      <aside className="sidebar">{links}</aside>
      <dialog
        className="mobile-sidebar"
        ref={modal}
        onClose={() => setOpen(false)}
      >
        <button
          autoFocus
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        >
          <X />
        </button>
        {links}
      </dialog>
      <div className="work">
        <header className="topbar">
          <button
            className="wide-only"
            aria-label="Collapse or expand sidebar"
            onClick={() => setThin(!thin)}
          >
            <PanelLeftClose />
          </button>
          <button
            className="narrow-only"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <strong>Admin Studio</strong>
          <span>{email}</span>
        </header>
        <main>
          {a.notice}
          {q.isPending ? (
            <p>Loading studio content…</p>
          ) : q.isError || !q.data?.website_settings?.length ? (
            <section className="panel">
              <h1>Studio data unavailable</h1>
              <p>Check the connection, migrations and initial seed.</p>
              <button onClick={() => q.refetch()}>Retry</button>
            </section>
          ) : (
            <Routes>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route
                path="login"
                element={<Navigate to="/admin/dashboard" replace />}
              />
              <Route path="dashboard" element={<Dashboard c={q.data} />} />
              {(["photo", "video"] as const).map((k) => (
                <Route key={k} path={k + "s"}>
                  <Route
                    index
                    element={<Library key={k} kind={k} c={q.data!} />}
                  />
                  <Route
                    path="new"
                    element={<EditRoute kind={k} c={q.data!} />}
                  />
                  <Route
                    path=":id/edit"
                    element={<EditRoute kind={k} c={q.data!} />}
                  />
                </Route>
              ))}
              <Route path="display-order" element={<Ordering c={q.data} />} />
              {Object.keys(modules).map((k) => (
                <Route
                  key={k}
                  path={k}
                  element={<Records key={k} module={k} c={q.data!} />}
                />
              ))}
              <Route path="activity" element={<Activity />} />
              <Route path="account" element={<Account email={email} />} />
              <Route
                path="*"
                element={
                  <p>
                    Page unavailable.{" "}
                    <Link to="/admin/dashboard">Open dashboard</Link>
                  </p>
                }
              />
            </Routes>
          )}
        </main>
      </div>
    </div>
  );
}
export default function Admin() {
  const { session, state, check } = useAccess(),
    loc = useLocation(),
    mode = loc.pathname.split("/").pop() || "";
  useEffect(() => {
    const el = document.createElement("meta");
    el.name = "robots";
    el.content = "noindex, nofollow";
    document.head.append(el);
    document.title = "Admin Studio | Nikhar Makeovers";
    document.documentElement.lang = "en";
    return () => el.remove();
  }, []);
  if (state === "loading")
    return (
      <main className="studio panel" role="status">
        Checking your session…
      </main>
    );
  if (state !== "admin" || ["forgot-password", "reset-password"].includes(mode))
    return (
      <Login
        key={mode}
        mode={mode}
        state={state}
        session={session}
        recheck={check}
      />
    );
  return <Workspace email={session?.user.email || ""} />;
}
