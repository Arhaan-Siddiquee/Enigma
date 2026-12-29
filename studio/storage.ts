import { blank, Doc, N, parse, uid, Point } from "./model";
import { createClient, LiveMap } from "@liveblocks/client";

export type Snapshot = {
  label: string;
  time: number;
  doc: Doc;
  base?: Doc;
  branch?: boolean;
};
export type Peer = Point & {
  page: string;
  selected: string[];
  message: string;
};
export type Change = { key: string; from?: string; to?: string };
export function records(d: Doc) {
  const { nodes, ...head } = d;
  return new Map<string, string>([
    ["@", JSON.stringify(head)],
    ...nodes.map(
      (n) =>
        [
          n.id,
          JSON.stringify(
            Object.fromEntries(
              Object.entries(n).sort(([a], [b]) => a.localeCompare(b))
            )
          ),
        ] as [string, string]
    ),
  ]);
}
export function diff(a: Doc, b: Doc) {
  const x = records(a),
    y = records(b);
  return [...new Set([...x.keys(), ...y.keys()])]
    .filter((k) => x.get(k) !== y.get(k))
    .map((key) => ({ key, from: x.get(key), to: y.get(key) }));
}
function decode(m: Map<string, string>) {
  const { nodes, ...head } = blank();
  for (const [k, v] of m)
    if (k !== "@") {
      const n: N = JSON.parse(v);
      if (n.id !== k) throw Error("Bad key");
      nodes.push(n);
    }
  return parse({ ...JSON.parse(m.get("@") || JSON.stringify(head)), nodes });
}
export function patch(d: Doc, changes: Change[], force = false) {
  const m = records(d);
  for (const c of changes)
    if (force || m.get(c.key) === c.from) {
      if (c.to) m.set(c.key, c.to);
      else m.delete(c.key);
    }
  return decode(m);
}
export function reverse(changes: Change[]) {
  return changes.map((c) => ({ key: c.key, from: c.to, to: c.from }));
}
export function conflicts(base: Doc, branch: Doc, current: Doc) {
  const m = records(current);
  return diff(base, branch)
    .filter((c) => m.get(c.key) !== c.to)
    .map((c) => ({ ...c, conflict: m.get(c.key) !== c.from }));
}
let db: Promise<IDBDatabase>;
function open() {
  return (db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("enigma-studio", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("documents");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}
export async function read<T>(key: string): Promise<T | undefined> {
  const database = await open();
  return new Promise((resolve, reject) => {
    const req = database
      .transaction("documents")
      .objectStore("documents")
      .get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function write(key: string, value: unknown) {
  const database = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = database.transaction("documents", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.objectStore("documents").put(value, key);
  });
}
export type Recent = { id: string; name: string; deleted?: boolean };
export function recent(): Recent[] {
  return JSON.parse(localStorage.getItem("enigma:recent") || "[]");
}
export function remember(item: Recent) {
  localStorage.setItem(
    "enigma:recent",
    JSON.stringify(
      [item, ...recent().filter((i) => i.id !== item.id)].slice(0, 80)
    )
  );
}
export const publicKey = process.env.NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY;
export const address = (id: string) => "/editor?doc=" + encodeURIComponent(id);
export async function newLocal(doc = blank()) {
  const id = "local-" + uid();
  await write(id, doc);
  remember({ id, name: doc.name });
  location.assign(address(id));
}
export function enterStudio(id: string) {
  if (!publicKey) throw Error("Liveblocks public key missing");
  return createClient({ publicApiKey: publicKey, throttle: 32 }).enterRoom<
    { pointer: Peer | null },
    Record<string, string | LiveMap<string, string>>
  >("enigma-v2-" + id, {
    initialPresence: { pointer: null },
    initialStorage: {},
  });
}
export function connect(
  id: string,
  receive: (d: Doc) => void,
  status: (s: string) => void,
  peers: (p: Peer[]) => void
) {
  let active = true,
    send: (c: Change[]) => void = () => {},
    presence: (p: Peer) => void = () => {},
    close = () => {};
  const fail = () => status("Sync error");
  const recovery = "enigma:pending:" + id;
  let revision = 0;
  if (id.startsWith("shared-") && publicKey) {
    const { room, leave } = enterStudio(id);
    const sync = () =>
      status(
        room.getStatus() === "connected"
          ? room.getStorageStatus() === "synchronized"
            ? "Synced"
            : "Syncing…"
          : "Offline"
      );
    room.subscribe("status", sync);
    room.subscribe("storage-status", sync);
    room.subscribe("error", fail);
    room.subscribe("others", (others) =>
      peers(
        others.map((o) => {
          const p = o.presence?.pointer;
          return p &&
            Number.isFinite(p.x) &&
            Number.isFinite(p.y) &&
            typeof p.message === "string" &&
            Array.isArray(p.selected)
            ? {
                ...p,
                message: p.message.slice(0, 200),
                selected: p.selected.slice(0, 100),
              }
            : { page: "", x: 0, y: 0, selected: [], message: "" };
        })
      )
    );
    presence = (pointer) => room.updatePresence({ pointer });
    room
      .getStorage()
      .then(({ root }) => {
        if (!active) return;
        // New rooms store independent fields directly on the server-created root.
        // Continue reading the earlier nested map when a room already has one.
        const map = () => {
          const m = root.get("records");
          return m instanceof LiveMap ? m : null;
        };
        const refresh = () => {
          try {
            const m = map();
            const values = new Map<string, string>();
            if (m) {
              for (const [key, v] of m.entries()) values.set(key, v);
            } else
              for (const [key, v] of Object.entries(root.toObject()))
                if (key.startsWith("v2_") && typeof v === "string")
                  values.set(key.slice(3), v);
            receive(decode(values));
            sync();
          } catch {
            fail();
          }
        };
        send = (changes) =>
          room.batch(() => {
            const old = map();
            for (const c of changes) {
              const key = old ? c.key : "v2_" + c.key;
              if (c.to) (old || root).set(key, c.to);
              else (old || root).delete(key);
            }
          });
        room.subscribe(root, refresh, { isDeep: true });
        refresh();
      })
      .catch(fail);
    close = leave;
  } else {
    const channel = new BroadcastChannel("enigma:" + id);
    read<Doc>(id)
      .then((doc) => {
        if (!active) return;
        const pending = sessionStorage.getItem(recovery);
        const current = doc ? parse(doc) : blank();
        if (pending) {
          const next = patch(current, JSON.parse(pending));
          receive(next);
          write(id, next)
            .then(() => {
              if (!revision) sessionStorage.removeItem(recovery);
            })
            .catch(fail);
        } else receive(current);
        status("On device");
      })
      .catch(() => status("Recovery failed"));
    channel.onmessage = () =>
      read<Doc>(id)
        .then((doc) => {
          if (doc && active) receive(parse(doc));
        })
        .catch(fail);
    send = () => channel.postMessage("updated");
    close = () => channel.close();
  }
  return {
    save(d: Doc, changes: Change[]) {
      if (id.startsWith("shared-")) {
        send(changes);
        return;
      }
      const batch = ++revision;
      try {
        sessionStorage.setItem(recovery, JSON.stringify(changes));
      } catch {
        sessionStorage.removeItem(recovery);
      }
      status("Saving…");
      write(id, d)
        .then(() => {
          if (!active || revision !== batch) return;
          sessionStorage.removeItem(recovery);
          send(changes);
          status("On device");
        })
        .catch(() => status("Save failed"));
    },
    point: (p: Peer) => presence(p),
    close: () => {
      active = false;
      close();
    },
  };
}
