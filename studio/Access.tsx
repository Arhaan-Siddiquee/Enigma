import { useEffect, useState } from "react";
import { createAuthClient } from "@neon/auth/next";
import { ArrowUpRight, Lock, Globe, Mail, Users, Play } from "lucide-react";
import { Mark } from "@/components/Mark";
import { address } from "./storage";
import { FileItem, Member, request } from "./cloud";
import { bounds, world } from "./model";
import type { Editor } from "./useEditor";
import { Scene } from "./Scene";
import { Present } from "./Preview";

export const auth = createAuthClient();
const message = (err: unknown) =>
  err instanceof Error ? err.message : "Could not complete the request.";
const cloudUrl = (id: string) => address("cloud-" + id);
const modes = {
  login: "Sign in",
  join: "Create account",
  verify: "Verify email",
  recover: "Send reset code",
  reset: "Reset password",
};
function Login() {
  const [mode, show] = useState<keyof typeof modes>("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [otp, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, report] = useState("");
  const code = mode === "verify" || mode === "reset";
  async function submit(social = false) {
    setBusy(true);
    report("");
    try {
      if (social) {
        const callback = new URL("/editor", location.origin);
        const doc = new URLSearchParams(location.search).get("doc");
        if (doc) callback.searchParams.set("doc", doc);
        callback.searchParams.set("account", "1");
        const { error } = await auth.signIn.social({
          provider: "google",
          callbackURL: callback.href,
        });
        if (error) throw Error(error.message || "Google sign-in unavailable.");
        return;
      }
      const key = email.trim().toLowerCase();
      const result =
        mode === "login"
          ? await auth.signIn.email({ email: key, password })
          : mode === "join"
            ? await auth.signUp.email({
                email: key,
                password,
                name: key.split("@")[0],
              })
            : mode === "verify"
              ? await auth.emailOtp.verifyEmail({ email: key, otp })
              : mode === "recover"
                ? await auth.emailOtp.sendVerificationOtp({
                    email: key,
                    type: "forget-password",
                  })
                : await auth.emailOtp.resetPassword({
                    email: key,
                    otp,
                    password,
                  });
      if (result.error) {
        if (result.error.code === "EMAIL_NOT_VERIFIED") {
          show("verify");
          return;
        }
        throw Error(result.error.message || "Check your credentials.");
      }
      setPassword("");
      setCode("");
      if (mode === "join") show("verify");
      else if (mode === "recover") show("reset");
      else if (mode === "reset") {
        show("login");
        report("Password reset. Sign in with your new password.");
      } else location.reload();
    } catch (err) {
      report(message(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className='access'
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className='emblem'>
        <Mark />
      </div>
      <h2>
        {code
          ? "Check your email"
          : mode === "recover"
            ? "Recover your account"
            : mode === "join"
              ? "Create your account"
              : "Welcome to Enigma"}
      </h2>
      <p>
        {code
          ? "Enter the code sent to " + email + "."
          : "Sign in to open private files, send invitations and collaborate."}
      </p>
      {!code &&
        mode !== "recover" &&
        !document.documentElement.hasAttribute("data-desktop") && (
          <button
            className='social'
            type='button'
            disabled={busy}
            onClick={() => submit(true)}
          >
            Continue with Google <ArrowUpRight />
          </button>
        )}
      {!code && (
        <label>
          Email
          <input
            type='email'
            autoComplete='email'
            required
            value={email}
            placeholder='you@studio.com'
            onChange={(ev) => setEmail(ev.target.value)}
          />
        </label>
      )}
      {code && (
        <label>
          Verification code
          <input
            required
            autoComplete='one-time-code'
            inputMode='numeric'
            value={otp}
            onChange={(ev) => setCode(ev.target.value.trim())}
          />
        </label>
      )}
      {mode !== "recover" && mode !== "verify" && (
        <label>
          {mode === "reset" ? "New password" : "Password"}
          <input
            type='password'
            minLength={8}
            required
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
          />
        </label>
      )}
      {notice && <p role='alert'>{notice}</p>}
      <button className='primary' disabled={busy}>
        {busy ? "Working…" : modes[mode]}
      </button>
      <div className='spread'>
        <button
          type='button'
          onClick={() => {
            report("");
            show(mode === "login" ? "join" : "login");
          }}
        >
          {mode === "login" ? "Create account" : "Back to sign in"}
        </button>
        {mode === "login" && (
          <button
            type='button'
            onClick={() => {
              report("");
              show("recover");
            }}
          >
            Forgot password?
          </button>
        )}
        {code && (
          <button
            type='button'
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const result = await auth.emailOtp.sendVerificationOtp({
                  email,
                  type:
                    mode === "verify"
                      ? "email-verification"
                      : "forget-password",
                });
                report(result.error?.message || "Check your inbox.");
              } catch (err) {
                report(message(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            Resend code
          </button>
        )}
      </div>
    </form>
  );
}

export function AccountButton({ e }: { e: Editor }) {
  const { data } = auth.useSession();
  return (
    <button
      title='Account and invitations'
      className='accountBtn'
      onClick={() => e.open("Account")}
    >
      {data?.user ? (
        <>
          <Mail />
          {data.user.name.slice(0, 14)}
        </>
      ) : (
        "Sign in"
      )}
    </button>
  );
}
export function Access({ e, share = false }: { e: Editor; share?: boolean }) {
  const { data, isPending, error } = auth.useSession();
  const user = data?.user;
  const [files, setFiles] = useState<FileItem[]>([]),
    [members, setMembers] = useState<Member[]>([]),
    [link, setLink] = useState(false),
    [loaded, setLoaded] = useState(false);
  const [email, setEmail] = useState(""),
    [role, choose] = useState("editor"),
    [busy, setBusy] = useState(false),
    [notice, report] = useState("");
  const id = e.id.slice(6),
    owner = e.role === "owner",
    manage = share && owner;
  const url = location.origin + address(e.id) + "&page=" + e.page.id;
  useEffect(() => {
    if (!user?.id) return;
    let live = true;
    setLoaded(false);
    if (manage)
      request<{ members: Member[]; enabled: boolean }>("members", { id })
        .then((v) => {
          if (live) {
            setMembers(v.members);
            setLink(v.enabled);
            setLoaded(true);
          }
        })
        .catch((err) => {
          if (live) report(message(err));
        });
    else if (!share)
      request<{ files: FileItem[] }>("list")
        .then((v) => {
          if (live) {
            setFiles(v.files);
            setLoaded(true);
          }
        })
        .catch((err) => {
          if (live) report(message(err));
        });
    return () => {
      live = false;
    };
  }, [id, user?.id, manage, share]);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    report("");
    try {
      await fn();
    } catch (err) {
      report(message(err));
    } finally {
      setBusy(false);
    }
  }
  async function manageAccess(action: string, params: Record<string, unknown>) {
    await request(action, { id, ...params });
    const fresh = await request<{ members: Member[]; enabled: boolean }>(
      "members",
      { id }
    );
    setMembers(fresh.members);
    setLink(fresh.enabled);
    setEmail("");
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      report("Link copied.");
    } catch {
      prompt("Copy link", value);
    }
  }
  if (isPending) return <p>Checking your session…</p>;
  if (!user)
    return error && error.status === 503 ? (
      <p>
        Cloud access is not configured on this host. Local editing still works.
      </p>
    ) : (
      <Login />
    );
  return (
    <div className='access'>
      <div className='spread'>
        <strong>{user.email}</strong>
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              const result = await auth.signOut();
              if (result.error) throw Error("Sign out failed.");
              location.replace("/editor");
            })
          }
        >
          Sign out
        </button>
      </div>
      {notice && <p role='status'>{notice}</p>}
      {!share && (
        <>
          <h2>Files & invitations</h2>
          {!loaded && !notice && <p>Loading…</p>}
          {loaded && !files.length && (
            <p>Your private designs and invitations will appear here.</p>
          )}
          {files.map((file) => (
            <div key={file.id} className='fileRow'>
              <div>
                <strong>{file.name}</strong>
                <small>
                  {file.pending ? "Invitation · " : ""}
                  {file.role}
                </small>
              </div>
              {file.pending ? (
                <>
                  <button
                    disabled={busy}
                    className='primary'
                    onClick={() =>
                      run(async () => {
                        await request("accept", { id: file.id });
                        location.assign(cloudUrl(file.id));
                      })
                    }
                  >
                    Accept
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await request("decline", { id: file.id });
                        setFiles(files.filter((x) => x.id !== file.id));
                      })
                    }
                  >
                    Decline
                  </button>
                </>
              ) : (
                <a href={cloudUrl(file.id)}>Open ↗</a>
              )}
            </div>
          ))}
          <button onClick={() => e.open("Share")}>
            <Users />
            {e.shared ? "Share this file" : "Save a private cloud copy"}
          </button>
        </>
      )}
      {share && !e.shared && (
        <>
          <h2>
            <Lock /> Private by default
          </h2>
          <p>
            This design lives in this browser. Create a cloud copy to invite
            people. Your local original stays here.
          </p>
          <button
            className='primary'
            disabled={busy}
            onClick={() =>
              run(async () => {
                const v = await request<{ id: string }>("create", {
                  doc: e.doc,
                });
                location.assign(cloudUrl(v.id) + "&share=1");
              })
            }
          >
            Create private copy
          </button>
        </>
      )}
      {manage && loaded && (
        <>
          <form
            className='invite'
            onSubmit={(ev) => {
              ev.preventDefault();
              void run(async () => {
                await manageAccess("invite", { email, role });
                report(
                  "Invitation added. Send the file link or ask them to open Files & invitations."
                );
              });
            }}
          >
            <input
              type='email'
              required
              aria-label='Invite email'
              placeholder='Invite by email'
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
            />
            <select
              aria-label='Invite role'
              value={role}
              onChange={(ev) => choose(ev.target.value)}
            >
              <option value='editor'>Can edit</option>
              <option value='viewer'>Can view</option>
            </select>
            <button className='primary' disabled={busy}>
              Invite
            </button>
          </form>
          <p>
            In-app invitations expire after seven days. People must verify the
            invited email. No email is sent.
          </p>
          <h4>People with access</h4>
          <div className='fileRow'>
            <strong>You</strong>
            <small>Owner</small>
          </div>
          {members.map((m) => (
            <div className='fileRow' key={m.email}>
              <div>
                {m.email}
                <small>{m.status}</small>
              </div>
              {m.status === "Expired" ? (
                <button
                  onClick={() =>
                    run(() =>
                      manageAccess("invite", { email: m.email, role: m.role })
                    )
                  }
                >
                  Renew
                </button>
              ) : (
                <select
                  aria-label={"Role for " + m.email}
                  disabled={busy}
                  value={m.role}
                  onChange={(ev) =>
                    run(() =>
                      manageAccess("invite", {
                        email: m.email,
                        role: ev.target.value,
                      })
                    )
                  }
                >
                  <option value='viewer'>Can view</option>
                  <option value='editor'>Can edit</option>
                </select>
              )}
              <button
                disabled={busy}
                onClick={() =>
                  run(() => manageAccess("remove", { email: m.email }))
                }
              >
                Remove
              </button>
            </div>
          ))}
          <h4>General access</h4>
          <div className='row'>
            {link ? <Globe /> : <Lock />}
            <select
              aria-label='General access'
              value={link ? "public" : "private"}
              disabled={busy}
              onChange={(ev) =>
                run(() =>
                  manageAccess("link", {
                    enabled: ev.target.value === "public",
                  })
                )
              }
            >
              <option value='private'>Only invited people</option>
              <option value='public'>Anyone with the link can view</option>
            </select>
          </div>
          <p>
            {link
              ? "Anyone with this link can read all pages and layers. Only invited editors can change them."
              : "Forwarding the link does not grant access."}
          </p>
        </>
      )}
      {share && e.shared && (
        <>
          {!owner && (
            <p>Only the owner can invite people and change permissions.</p>
          )}
          <div className='row'>
            <button className='primary' onClick={() => copy(url)}>
              Copy file link
            </button>
            <button onClick={() => copy(url + "&play=" + (e.n?.id || ""))}>
              Copy prototype link
            </button>
          </div>
          <div className='row'>
            <button onClick={() => e.open("Chat")}>Cursor chat</button>
            <button onClick={() => e.open("Reactions")}>React</button>
          </div>
        </>
      )}
    </div>
  );
}
export function Viewer({ e }: { e: Editor }) {
  const box = bounds(
    e.nodes
      .filter((n) => n.parent === "root" && !n.hidden)
      .map((n) => world(e.nodes, n))
  );
  const [scale, zoom] = useState(1);
  return (
    <div className='studio viewer' data-theme={e.prefs.theme}>
      <header>
        <a href='/'>
          <Mark />
        </a>
        <strong>{e.doc.name}</strong>
        <small>View only</small>
        <div className='grow' />
        <select
          aria-label='Page'
          value={e.page.id}
          onChange={(ev) => e.go(ev.target.value)}
        >
          {e.doc.pages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button onClick={() => zoom(Math.max(1, scale - 1))}>−</button>
        <button onClick={() => zoom(Math.min(8, scale + 1))}>+</button>
        <button onClick={() => e.open("Present")}>
          <Play /> Present
        </button>
        <AccountButton e={e} />
      </header>
      <div style={{ flex: 1, overflow: "auto" }}>
        <svg
          width={scale * 100 + "%"}
          height={scale * 100 + "%"}
          viewBox={[box.x - 32, box.y - 32, box.w + 64, box.h + 64].join(" ")}
        >
          <Scene nodes={e.nodes} />
        </svg>
      </div>
      {e.panel === "Present" && <Present e={e} />}
      {e.panel === "Account" && (
        <div className='veil'>
          <div className='dialog'>
            <button onClick={() => e.open("")}>Close</button>
            <Access e={e} />
          </div>
        </div>
      )}
    </div>
  );
}
