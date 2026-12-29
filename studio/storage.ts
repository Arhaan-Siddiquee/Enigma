import { blank, Doc, parse, uid, Point } from "./model";
import { connectCloud, type Role } from "./cloud";

import { patch, type Change } from "./changes";
export * from "./changes";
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

export const address = (id: string) => "/editor?doc=" + encodeURIComponent(id);
export async function newLocal(doc = blank()) {
  const id = "local-" + uid();
  await write(id, doc);
  remember({ id, name: doc.name });
  location.assign(address(id));
}
export function connect(
  id: string,
  receive: (d: Doc) => void,
  status: (s: string) => void,
  peers: (p: Peer[]) => void,
  access: (role: Role | null) => void,
  notify: (message: string) => void
) {
  if (id.startsWith("cloud-"))
    return connectCloud(id, receive, status, peers, access, notify);
  let active = true;
  const fail = () => status("Sync error");
  const recovery = "enigma:pending:" + id;
  let revision = 0;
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
  return {
    save(d: Doc, changes: Change[]) {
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
          channel.postMessage("updated");
          status("On device");
        })
        .catch(() => status("Save failed"));
    },
    point: (_p: Peer) => {},
    close: () => {
      active = false;
      channel.close();
    },
  };
}
