import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { backend, clearPrivate, db } from "../lib/data";
import { Field, useAction } from "./ui";
export function useAccess() {
  const [session, setSession] = useState<Session | null>(null),
    [state, setState] = useState("loading"),
    [revision, check] = useState(0);
  const currentUser = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!db) {
      setState("out");
      return;
    }
    const { data } = db.auth.onAuthStateChange((event, s) => {
      const identity = s?.user.id;
      if (!s || identity !== currentUser.current) {
        clearPrivate();
        setState(s ? "loading" : "out");
      }
      currentUser.current = identity;
      setSession(s);
      if (event === "PASSWORD_RECOVERY")
        sessionStorage.setItem("studio-recovery", identity || "");
      check((n) => n + 1);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let ignore = false;
    if (!session) return;
    async function verify() {
      try {
        const client = backend(),
          { data: level, error } =
            await client.auth.mfa.getAuthenticatorAssuranceLevel();
        if (error) throw error;
        if (level.nextLevel === "aal2" && level.currentLevel !== "aal2") {
          if (!ignore) setState("mfa");
          return;
        }
        const r = await client.rpc("is_admin");
        if (r.error) throw r.error;
        if (!ignore) setState(r.data ? "admin" : "denied");
      } catch {
        if (!ignore) setState("failed");
      }
    }
    void verify();
    const timer = setInterval(verify, 60000);
    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, [session, revision]);
  return { session, state, check: () => check((n) => n + 1) };
}
export async function logout() {
  const { error } = await backend().auth.signOut({ scope: "local" });
  if (error) throw error;
  sessionStorage.removeItem("studio-recovery");
  clearPrivate();
}
export function Login({
  mode,
  state,
  session,
  recheck,
}: {
  mode: string;
  state: string;
  session: Session | null;
  recheck: () => void;
}) {
  const [email, setEmail] = useState(""),
    [pass, setPass] = useState(""),
    [code, setCode] = useState(""),
    [show, setShow] = useState(false);
  const action = useAction(),
    nav = useNavigate();
  const recovery = mode === "reset-password",
    forgot = mode === "forgot-password",
    challenge = state === "mfa",
    denied = state === "denied" || state === "failed";
  const title = challenge
    ? "Verify your authenticator"
    : denied
      ? "Administrator access"
      : forgot
        ? "Reset your password"
        : recovery
          ? "Choose a new password"
          : "Admin Studio";
  async function submit() {
    const client = backend();
    if (challenge) {
      const factors = await client.auth.mfa.listFactors();
      const f = factors.data?.totp[0];
      if (!f) throw Error("Your authenticator is unavailable.");
      const { error } = await client.auth.mfa.challengeAndVerify({
        factorId: f.id,
        code,
      });
      if (error) throw error;
      recheck();
      return;
    }
    if (denied) {
      await logout();
      nav("/admin/login");
      return;
    }
    if (forgot) {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: location.origin + "/admin/reset-password",
      });
      if (error) throw error;
      return;
    }
    if (recovery) {
      if (
        !session ||
        session.user.id !== sessionStorage.getItem("studio-recovery") ||
        state !== "admin"
      )
        throw Error(
          "Request a fresh recovery link from the authorised email address.",
        );
      const { error } = await client.auth.updateUser({ password: pass });
      if (error) throw error;
      await logout();
      nav("/admin/login");
      return;
    }
    const { error } = await client.auth.signInWithPassword({
      email,
      password: pass,
    });
    if (error) throw error;
    setPass("");
  }
  return (
    <main className="studio login-page">
      <div className="login-card">
        <img src="/brand.svg" className="login-logo" alt="Nikhar Makeovers" />
        <div className="lock">
          <LockKeyhole size={19} />
        </div>
        <h1>{title}</h1>
        <p>
          {challenge
            ? "Enter the six-digit code from your authenticator."
            : denied
              ? state === "failed"
                ? "The server could not verify your session."
                : "This account does not have active studio access."
              : forgot
                ? "Enter the email address registered to your studio account."
                : recovery
                  ? "Open this page from the link in your recovery email."
                  : "Sign in to manage your studio website."}
        </p>
        {!db && (
          <p className="notice">
            Admin Studio requires a Supabase connection. Configure the project
            URL and publishable key to sign in.
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void action.run(
              submit,
              forgot
                ? "If the account is eligible, a recovery email is on its way."
                : "",
            );
          }}
        >
          {!denied &&
            (challenge ? (
              <Field label="Authentication code">
                <input
                  required
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </Field>
            ) : (
              <>
                {!recovery && (
                  <Field label="Email address">
                    <input
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Field>
                )}
                {!forgot && (
                  <Field label={recovery ? "New password" : "Password"}>
                    <span className="password">
                      <input
                        type={show ? "text" : "password"}
                        autoComplete={
                          recovery ? "new-password" : "current-password"
                        }
                        minLength={recovery ? 12 : 1}
                        value={pass}
                        onChange={(e) => setPass(e.target.value)}
                        required
                      />
                      <button
                        aria-label={show ? "Hide password" : "Show password"}
                        type="button"
                        onClick={() => setShow(!show)}
                      >
                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </span>
                  </Field>
                )}
              </>
            ))}
          {action.notice}
          <button className="primary" disabled={action.busy}>
            {action.busy
              ? "Please wait…"
              : denied
                ? "Sign out"
                : challenge
                  ? "Verify"
                  : forgot
                    ? "Send recovery email"
                    : recovery
                      ? "Update password"
                      : "Sign In"}
          </button>
        </form>
        {state === "failed" && (
          <button onClick={recheck}>Retry verification</button>
        )}
        <Link to={forgot ? "/admin/login" : "/admin/forgot-password"}>
          {forgot ? "Back to sign in" : "Forgot Password?"}
        </Link>
      </div>
    </main>
  );
}
export function Account({ email }: { email: string }) {
  const [current, password] = useState(""),
    [next, setNext] = useState(""),
    [code, setCode] = useState(""),
    [factor, setFactor] = useState<{ id: string; qr: string } | null>(null),
    [active, setActive] = useState("");
  const a = useAction();
  async function load() {
    const r = await backend().auth.mfa.listFactors();
    if (r.error) throw r.error;
    setActive(r.data.totp[0]?.id || "");
  }
  useEffect(() => {
    void a.run(load, "");
  }, []);
  async function reauth() {
    const { error } = await backend().auth.signInWithPassword({
      email,
      password: current,
    });
    if (error) throw error;
    if (active) {
      const v = await backend().auth.mfa.challengeAndVerify({
        factorId: active,
        code,
      });
      if (v.error) throw v.error;
    }
  }
  return (
    <>
      <h1>Account settings</h1>
      <section className="panel">
        <h2>{email}</h2>
        <p>
          Your session is verified against the active administrator role. Keep
          your authenticator available when changing account details.
        </p>
        {a.notice}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void a.run(async () => {
              await reauth();
              const r = await backend().auth.updateUser({ password: next });
              if (r.error) throw r.error;
              password("");
              setNext("");
            }, "Password updated.");
          }}
        >
          <Field label="Current password">
            <input
              required
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => password(e.target.value)}
            />
          </Field>
          <Field label="New password · minimum 12 characters">
            <input
              required
              type="password"
              minLength={12}
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </Field>
          {active && (
            <Field label="Authenticator code">
              <input
                required
                pattern="[0-9]{6}"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </Field>
          )}
          <button disabled={a.busy}>Change password</button>
        </form>
        <button
          disabled={a.busy}
          onClick={() =>
            void a.run(async () => {
              const r = await backend().auth.resetPasswordForEmail(email, {
                redirectTo: location.origin + "/admin/reset-password",
              });
              if (r.error) throw r.error;
            }, "Recovery email requested.")
          }
        >
          Email password reset
        </button>
      </section>
      <section className="panel">
        <h2>Two-factor authentication</h2>
        {active ? (
          <p>Authenticator enabled</p>
        ) : factor ? (
          <>
            <img width="180" src={factor.qr} alt="Scan in your authenticator" />
            <Field label="Six-digit code">
              <input
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </Field>
            <button
              onClick={() =>
                void a.run(async () => {
                  const r = await backend().auth.mfa.challengeAndVerify({
                    factorId: factor.id,
                    code,
                  });
                  if (r.error) throw r.error;
                  setFactor(null);
                  await load();
                }, "Authenticator verified.")
              }
            >
              Verify and enable
            </button>
          </>
        ) : (
          <button
            onClick={() =>
              void a.run(async () => {
                const client = backend();
                const stale = await client.auth.mfa.listFactors();
                for (const f of stale.data?.all || [])
                  if (f.status === "unverified")
                    await client.auth.mfa.unenroll({ factorId: f.id });
                const r = await client.auth.mfa.enroll({
                  factorType: "totp",
                  friendlyName: "Studio authenticator",
                });
                if (r.error) throw r.error;
                setFactor({ id: r.data.id, qr: r.data.totp.qr_code });
              }, "")
            }
          >
            Set up authenticator
          </button>
        )}
      </section>
      <button onClick={() => void a.run(logout, "")}>Log out</button>
    </>
  );
}
