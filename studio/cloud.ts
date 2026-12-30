import { parse, type Doc } from "./model";
import type { Peer } from "./storage";
import { diff, patch } from "./changes";
export type Role = "owner" | "editor" | "viewer";
export type FileItem = {
  id: string;
  role: Role;
  name: string;
  pending: boolean;
};
export type Member = {
  email: string;
  role: "editor" | "viewer";
  status: "Active" | "Pending" | "Expired";
};
export class CloudError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}
export async function request<T>(
  action: string,
  values: Record<string, unknown> = {}
): Promise<T> {
  const result = await fetch("/api/files", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...values }),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const data = await result.json().catch(() => null);
  if (!result.ok || !data)
    throw new CloudError(
      result.status,
      data?.error || "Cloud storage unavailable."
    );
  return data;
}
type Update = {
  account?: string;
  doc: Doc | null;
  role: Role;
  revision: number;
  peers: Peer[];
};
export function connectCloud(
  key: string,
  receive: (doc: Doc) => void,
  status: (s: string) => void,
  peers: (p: Peer[]) => void,
  access: (role: Role | null) => void,
  notify: (message: string) => void
) {
  const id = key.slice(6);
  let active = true,
    busy = false,
    timer: ReturnType<typeof setTimeout> | undefined;
  let revision = 0,
    base: Doc | undefined,
    current: Doc | undefined,
    dirty = false,
    refresh = false;
  let role: Role | null = null;
  let journal = "";
  function persist() {
    if (!journal) return;
    try {
      if (dirty && current && base)
        sessionStorage.setItem(journal, JSON.stringify(diff(base, current)));
      else sessionStorage.removeItem(journal);
    } catch {
      notify("Recovery storage full. Keep this tab open.");
    }
  }
  let pointer: Peer = { x: 0, y: 0, page: "", message: "", selected: [] };
  const schedule = (delay: number) => {
    clearTimeout(timer);
    if (active) timer = setTimeout(tick, delay);
  };
  const guard = (event: BeforeUnloadEvent) => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = true;
    }
  };
  async function tick() {
    if (!active || busy) return;
    busy = true;
    let delay = 1500;
    try {
      if (dirty && !refresh && current) {
        const sending = current;
        const result = await request<{ revision: number }>("save", {
          id,
          revision,
          doc: sending,
        });
        if (!active) return;
        revision = result.revision;
        base = sending;
        dirty = current !== sending;
        persist();
      } else {
        const result = await request<Update>("read", {
          id,
          revision,
          pointer: role === "viewer" ? undefined : pointer,
        });
        if (!active) return;
        if (
          result.role === "viewer" ||
          (journal && journal !== "pending:" + id + ":" + result.account)
        ) {
          if (dirty && base) {
            current = base;
            receive(base);
            notify("Access changed. Reopened the synced version.");
          }
          dirty = false;
          persist();
          journal = "";
        }
        if (
          result.role !== "viewer" &&
          result.account &&
          !journal &&
          result.doc
        ) {
          journal = "pending:" + id + ":" + result.account;
          try {
            const saved = sessionStorage.getItem(journal);
            if (saved) {
              const remote = parse(result.doc);
              const delta = JSON.parse(saved);
              const recovered = patch(remote, delta);
              base = remote;
              current = recovered;
              dirty = diff(remote, recovered).length > 0;
              notify(
                diff(remote, recovered).length < delta.length
                  ? "Recovered non-conflicting layers. Kept newer remote edits."
                  : "Recovered pending edits."
              );
            }
          } catch {
            notify("Could not restore pending changes.");
          }
        }
        refresh = false;
        if (result.role !== role) {
          role = result.role;
          access(role);
        }
        peers(result.peers);
        if (result.doc) {
          const remote = parse(result.doc);
          let next = remote;
          if (dirty && base && current) {
            const changes = diff(base, current);
            try {
              next = patch(remote, changes);
              const applied = diff(remote, next);
              if (applied.length < changes.length)
                notify("Kept newer changes to overlapping layers.");
              dirty = applied.length > 0;
            } catch {
              dirty = false;
              notify("Conflicting layout. Reopened the cloud version.");
            }
          }
          base = remote;
          current = next;
          revision = result.revision;
          receive(next);
          persist();
        }
      }
      status(dirty ? "Saving…" : role === "viewer" ? "View only" : "Synced");
      delay = dirty
        ? 80
        : document.hidden
          ? 10000
          : role === "viewer"
            ? 3000
            : 1300;
    } catch (error) {
      if (!active) return;
      if (error instanceof CloudError && [401, 403].includes(error.status)) {
        dirty = false;
        persist();
        journal = "";
        role = null;
        current = base = undefined;
        revision = 0;
        access(null);
        peers([]);
        status("Access required");
        delay = 8000;
      } else if (error instanceof CloudError && error.status === 409) {
        refresh = true;
        delay = 60;
      } else {
        refresh = true;
        status("Offline · retrying");
        delay = 5000;
      }
    } finally {
      busy = false;
      schedule(delay);
    }
  }
  const wake = () => schedule(0);
  window.addEventListener("online", wake);
  window.addEventListener("beforeunload", guard);
  document.addEventListener("visibilitychange", wake);
  void tick();
  return {
    save(doc: Doc) {
      current = doc;
      dirty = true;
      persist();
      status("Saving…");
      schedule(160);
    },
    point(p: Peer) {
      pointer = {
        ...p,
        selected: p.selected.slice(0, 100),
        message: p.message.slice(0, 200),
      };
    },
    close() {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("online", wake);
      window.removeEventListener("beforeunload", guard);
      document.removeEventListener("visibilitychange", wake);
    },
  };
}
