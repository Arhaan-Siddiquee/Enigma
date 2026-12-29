import { useState, useRef } from "react";
import { X } from "lucide-react";
import { Editor } from "./useEditor";
import { Doc, uid, N } from "./model";
import { batch, download, output, source } from "./output";
import {
  address,
  publicKey,
  read,
  write,
  newLocal,
  remember,
  recent,
  conflicts,
  patch,
  Snapshot,
} from "./storage";
import { choose, load } from "./media";
import { Pick, Num } from "./Controls";
import { Scene } from "./Scene";
import { Present, Preview } from "./Preview";
export function Panels({ e }: { e: Editor }) {
  const { panel, open, n, doc, id, shared } = e;
  const [format, F] = useState("png"),
    [scope, S] = useState(n ? "Selection" : "Page"),
    [scale, Z] = useState(1),
    [busy, B] = useState(false);
  const [files, R] = useState(recent),
    [snap, V] = useState<Snapshot>(),
    [keys, K] = useState<string[]>([]);
  const [proposed, P] = useState(""),
    file = useRef<FileSystemFileHandle>(),
    [original, O] = useState("");
  const close = () => open("");
  const link = location.origin + address(id) + "&page=" + e.page.id;
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      e.notify("Copied");
    } catch {
      prompt("Copy link", text);
    }
  };
  const changes = snap ? conflicts(snap.base || doc, snap.doc, doc) : [];
  async function run(fn: () => Promise<void>) {
    B(true);
    try {
      await fn();
    } catch (err) {
      e.notify(String(err).slice(0, 150));
    } finally {
      B(false);
    }
  }
  async function share() {
    if (
      !confirm(
        "Publish a separate public, editable copy? Anyone with access can edit this room."
      )
    )
      return;
    const key = "shared-" + uid();
    if (doc.nodes.some((v) => JSON.stringify(v).length > 90000))
      return e.notify("An image or path is too large for sharing");
    const { createClient, LiveMap } = await import("@liveblocks/client");
    const { room, leave } = createClient({
      publicApiKey: publicKey!,
    }).enterRoom("enigma-v2-" + key, {
      initialPresence: {},
      initialStorage: { records: new LiveMap<string, string>() },
    });
    try {
      const { root } = await room.getStorage();
      const { records } = await import("./storage");
      room.batch(() => {
        for (const [k, v] of records(doc)) root.get("records").set(k, v);
      });
      if (room.getStorageStatus() !== "synchronized")
        await new Promise<void>((ok, fail) => {
          const timeout = setTimeout(
            () => fail(Error("Sync timed out")),
            20000
          );
          room.subscribe("storage-status", (status) => {
            if (status === "synchronized") {
              clearTimeout(timeout);
              ok();
            }
          });
        });
      location.assign(address(key));
    } finally {
      leave();
    }
  }
  if (panel === "Present") return <Present e={e} />;
  const wide = ["Responsive", "Perspective", "Motion"].includes(panel);
  return (
    <div className='veil' onMouseDown={close}>
      <div
        role='dialog'
        aria-label={panel}
        className={"dialog " + (wide ? "wide" : "")}
        onMouseDown={(ev) => ev.stopPropagation()}
      >
        <div className='row'>
          <h3 className='grow'>{panel}</h3>
          <button title='Close' onClick={close}>
            <X />
          </button>
        </div>
        {panel === "Documents" && (
          <>
            <button onClick={() => newLocal()}>New local file</button>
            <button
              onClick={() => newLocal({ ...doc, name: doc.name + " copy" })}
            >
              Duplicate locally
            </button>
            {publicKey && (
              <>
                <a href={address("shared-" + uid())}>New public room</a>
                <a href='/editor?classic=1'>Classic shared canvas</a>
              </>
            )}
            <button
              onClick={() =>
                choose(".enigma,.json,image/*", (f) => load(e, f), e.notify)
              }
            >
              Import
            </button>
            <button
              onClick={() =>
                download(
                  new Blob([JSON.stringify(doc)], { type: "application/json" }),
                  doc.name + ".enigma"
                )
              }
            >
              Save .enigma
            </button>
            <button onClick={() => open("History")}>Versions & branches</button>
            <button onClick={() => open("Commands")}>Commands</button>
            <button onClick={() => open("Audit")}>Audit</button>
            <section>
              <h4>Recent documents</h4>
              {files.map((item) => (
                <div className='row' key={item.id}>
                  <a className='grow' href={address(item.id)}>
                    {item.name}
                  </a>
                  <small>
                    {item.id.startsWith("shared") ? "Public" : "Local"}
                  </small>
                  {item.id !== id && (
                    <button
                      onClick={() => {
                        remember({ ...item, deleted: !item.deleted });
                        R(recent());
                      }}
                    >
                      {item.deleted ? "Restore" : "Archive"}
                    </button>
                  )}
                </div>
              ))}
            </section>
          </>
        )}
        {panel === "Share" && (
          <>
            {shared ? (
              <>
                <p>
                  Public editing is enabled. Presentation links also grant
                  access to the editor.
                </p>
                <button onClick={() => copy(link)}>Copy edit link</button>
                <button onClick={() => copy(link + "&play=" + (n?.id || ""))}>
                  Copy prototype link
                </button>
                <button onClick={() => open("Chat")}>Cursor chat</button>
                <button onClick={() => open("Reactions")}>React</button>
              </>
            ) : (
              <>
                <p>
                  This file stays in this browser. Share a copy by exporting its
                  native file.
                </p>
                <button
                  onClick={() =>
                    download(
                      new Blob([JSON.stringify(doc)]),
                      doc.name + ".enigma"
                    )
                  }
                >
                  Download file
                </button>
                {publicKey && (
                  <button disabled={busy} onClick={() => run(share)}>
                    Create public editable copy
                  </button>
                )}
              </>
            )}
            {publicKey && <a href='/editor?classic=1'>Classic shared canvas</a>}
          </>
        )}
        {panel === "Reactions" &&
          ["❤️", "🔥", "🙌", "👍", "👋", "🎉"].map((message) => (
            <button
              key={message}
              onClick={() => {
                e.connection.current?.point({
                  ...e.center,
                  page: e.page.id,
                  message,
                  selected: e.ids,
                });
                close();
              }}
            >
              {message}
            </button>
          ))}
        {panel === "Export" && (
          <>
            <Pick
              label='Format'
              value={format}
              set={F}
              choices={["png", "jpg", "webp", "svg", "pdf", "enigma"]}
            />
            {format !== "enigma" && (
              <>
                <Pick
                  label='Scope'
                  value={scope}
                  set={S}
                  choices={[
                    "Page",
                    ...(n ? ["Selection", "Each selected layer"] : []),
                    ...(e.nodes.some((v) => v.kind === "frame")
                      ? ["All frames"]
                      : []),
                  ]}
                />
                <Num
                  label='Scale ×'
                  value={scale}
                  set={Z}
                  min={0.01}
                  max={10}
                  step={0.5}
                />
                <div className='row'>
                  {[0.5, 1, 2, 3, 4].map((v) => (
                    <button
                      key={v}
                      className={scale === v ? "active" : ""}
                      onClick={() => Z(v)}
                    >
                      {v}×
                    </button>
                  ))}
                </div>
                {n && scope === "Selection" && (
                  <Num
                    label='Width px'
                    value={n.w * scale}
                    min={1}
                    max={16000}
                    set={(v) => Z(v / n.w)}
                  />
                )}
                <p>
                  Backdrop blur and locally installed fonts may differ in
                  exported artwork.
                </p>
              </>
            )}
            <button
              className='primary'
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (format === "enigma")
                    download(
                      new Blob([JSON.stringify(doc)]),
                      doc.name + ".enigma"
                    );
                  else if (scope === "All frames" || scope.startsWith("Each"))
                    await batch(
                      e.nodes,
                      scope === "All frames"
                        ? e.nodes.filter((v) => v.kind === "frame")
                        : e.selected,
                      format,
                      scale
                    );
                  else
                    download(
                      await output(
                        e.nodes,
                        scope === "Selection" ? e.ids : [],
                        format,
                        scale
                      ),
                      ((scope === "Selection" ? n?.name : doc.name) ||
                        "Design") +
                        "." +
                        format
                    );
                  close();
                })
              }
            >
              {busy ? "Exporting…" : "Download"}
            </button>
          </>
        )}
        {panel === "History" && (
          <>
            <p>
              Snapshots are kept on this device. Restoring changes the current
              document for every connected editor.
            </p>
            <button
              onClick={() => {
                const label = prompt("Checkpoint name");
                if (label) e.checkpoint(label);
              }}
            >
              Save checkpoint
            </button>
            <button
              onClick={() =>
                run(async () => {
                  const name = prompt("New branch name");
                  if (!name) return;
                  const key = "local-" + uid();
                  await write(key, { ...doc, name });
                  await write("origin:" + key, { id, doc });
                  e.checkpoint("Branch · " + name);
                  location.assign(address(key));
                })
              }
            >
              Branch locally
            </button>
            <button
              onClick={() =>
                run(async () => {
                  const origin = await read<{ id: string; doc: Doc }>(
                    "origin:" + id
                  );
                  if (!origin)
                    throw Error("Open a local branch to send changes");
                  const snapshots =
                    (await read<Snapshot[]>("history:" + origin.id)) || [];
                  await write(
                    "history:" + origin.id,
                    [
                      {
                        doc,
                        base: origin.doc,
                        branch: true,
                        time: Date.now(),
                        label: "Merge " + doc.name,
                      },
                      ...snapshots,
                    ].slice(0, 30)
                  );
                  location.assign(address(origin.id));
                })
              }
            >
              Send branch to parent
            </button>
            {e.snapshots.map((s, i) => (
              <button
                className='spread'
                key={i}
                onClick={() => {
                  V(s);
                  K([]);
                }}
              >
                {s.label}
                <small>{new Date(s.time).toLocaleString()}</small>
              </button>
            ))}
            {snap && (
              <section>
                <h4>{snap.label}</h4>
                {snap.doc.nodes
                  .filter((v) => v.parent === "root")
                  .slice(0, 6)
                  .map((v) => (
                    <svg
                      key={v.id}
                      width='120'
                      height='90'
                      viewBox={[v.x, v.y, v.w, v.h].join(" ")}
                    >
                      <Scene nodes={snap.doc.nodes} root={v.id} />
                    </svg>
                  ))}
                <p>
                  {changes.length} changed records. Checking a conflict accepts
                  the incoming record.
                </p>
                {changes.map((c) => (
                  <div key={c.key}>
                    <label>
                      <input
                        style={{ width: 20 }}
                        type='checkbox'
                        checked={keys.includes(c.key)}
                        onChange={() =>
                          K(
                            keys.includes(c.key)
                              ? keys.filter((k) => k !== c.key)
                              : [...keys, c.key]
                          )
                        }
                      />
                      {c.conflict ? "Conflict · " : ""}
                      {c.key === "@"
                        ? "Pages and styles"
                        : JSON.parse(c.to || c.from || "{}").name}
                      {!c.to ? " (removed)" : ""}
                    </label>
                  </div>
                ))}
                <button
                  disabled={!keys.length}
                  onClick={() => {
                    try {
                      const next = patch(
                        doc,
                        changes.filter((c) => keys.includes(c.key)),
                        true
                      );
                      e.checkpoint("Before merge");
                      e.commit(next);
                      close();
                    } catch {
                      e.notify("Include dependent layers and pages");
                    }
                  }}
                >
                  Merge selected
                </button>
                <button
                  onClick={() => {
                    if (confirm("Restore this version?")) {
                      e.checkpoint("Before restore");
                      e.commit(snap.doc);
                      e.go(snap.doc.pages[0].id);
                      close();
                    }
                  }}
                >
                  Restore version
                </button>
              </section>
            )}
          </>
        )}
        {panel === "Audit" && <Audit e={e} />}
        {wide &&
          (n || e.nodes.length ? (
            <Preview e={e} />
          ) : (
            <p>Draw or select a frame first.</p>
          ))}
        {panel === "Sync" && n && (
          <>
            <p>
              Choose a local .tsx file. Only the block between the Enigma
              markers will be replaced. Imported code is never executed.
            </p>
            {"showOpenFilePicker" in window ? (
              <>
                <button
                  onClick={() =>
                    run(async () => {
                      const [handle] = await (
                        window as unknown as {
                          showOpenFilePicker: () => Promise<
                            FileSystemFileHandle[]
                          >;
                        }
                      ).showOpenFilePicker();
                      if (!handle.name.endsWith(".tsx"))
                        throw Error("Select a TSX file");
                      const text = await (await handle.getFile()).text(),
                        start = "// enigma:start " + n.id,
                        end = "// enigma:end " + n.id,
                        i = text.indexOf(start),
                        j = text.indexOf(end);
                      if (text.trim() && (i < 0 || j < i))
                        throw Error(
                          "Choose an empty file or one already linked to this component"
                        );
                      file.current = handle;
                      O(text);
                      P(
                        (i >= 0 ? text.slice(0, i) : "") +
                          start +
                          "\n" +
                          source(doc, n.id, "TSX") +
                          "\n" +
                          end +
                          (j >= 0 ? text.slice(j + end.length) : "")
                      );
                    })
                  }
                >
                  Choose TSX file
                </button>
                {proposed && (
                  <>
                    <h4>Current</h4>
                    <pre>{original}</pre>
                    <h4>Proposed</h4>
                    <pre>{proposed}</pre>
                    <button
                      onClick={() =>
                        run(async () => {
                          const handle = file.current!;
                          if (
                            (await (await handle.getFile()).text()) !== original
                          )
                            throw Error("File changed. Reopen it to compare.");
                          const w = await handle.createWritable();
                          await w.write(proposed);
                          await w.close();
                          close();
                        })
                      }
                    >
                      Apply to {file.current?.name}
                    </button>
                  </>
                )}
              </>
            ) : (
              <p>
                Local file access is unavailable here. Download TSX from
                Inspect.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
export function contrast(a: string, b: string) {
  function light(s: string) {
    return [1, 3, 5].reduce((sum, k, i) => {
      const v = parseInt(s.slice(k, k + 2), 16) / 255;
      return (
        sum +
        [0.2126, 0.7152, 0.0722][i] *
          (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
  }
  const x = light(a),
    y = light(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function Audit({ e }: { e: Editor }) {
  const issues: { n: N; label: string; fix?: Partial<N> }[] = [];
  const used = new Set(e.doc.nodes.map((v) => v.instance)),
    colors = [...new Set(e.nodes.map((v) => v.fill))].slice(0, 200);
  for (const n of e.nodes) {
    const add = (label: string, fix?: Partial<N>) =>
      issues.push({ n, label, fix });
    if (n.kind === "text") {
      const bg = e.by.get(n.parent)?.fill || "#ffffff",
        c = contrast(n.fill, bg);
      if (
        c <
        ((n.fontSize || 24) >= 24 ||
        ((n.fontSize || 24) >= 18.67 && (n.weight || 400) >= 700)
          ? 3
          : 4.5)
      )
        add("Contrast " + c.toFixed(2) + " to 1", {
          fill:
            contrast("#ffffff", bg) > contrast("#000000", bg)
              ? "#ffffff"
              : "#000000",
        });
      if (!n.style) add("Unlinked type");
    }
    if (n.target || n.url) {
      if (!n.label) add("Missing accessible label");
      if (Math.min(n.w, n.h) < 24) add("Small target");
    }
    if (n.main && !used.has(n.id)) add("Unused component");
    if (n.instance && !e.doc.nodes.some((v) => v.id === n.instance))
      add("Broken reference");
    const close = colors.find(
      (c) =>
        c !== n.fill &&
        [1, 3, 5].every(
          (i) =>
            Math.abs(
              parseInt(c.slice(i, i + 2), 16) -
                parseInt(n.fill.slice(i, i + 2), 16)
            ) < 6
        )
    );
    if (close) add("Similar fill " + close, { fill: close });
  }
  return (
    <>
      <p>
        Checks use solid parent fills. Verify contrast, transparency and reading
        order manually.
      </p>
      <p>
        {issues.length} layer issues ·{" "}
        {
          e.doc.tokens.filter((t) => !e.doc.nodes.some((v) => v.token === t.id))
            .length
        }{" "}
        unused variables
      </p>
      {issues.map(({ n, label, fix }, i) => (
        <div className='row' key={i}>
          <button
            className='grow'
            onClick={() => {
              e.select([n.id]);
              e.fit([n]);
              e.open("");
            }}
          >
            {n.name} · {label}
          </button>
          {fix && (
            <button onClick={() => e.change(fix, [n.id])}>
              Apply {fix.fill}
            </button>
          )}
        </div>
      ))}
    </>
  );
}
