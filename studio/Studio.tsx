"use client";
import { QuickTour } from "./QuickTour";
import { useCallback, useEffect, useState, useRef } from "react";
import { Access, Viewer, AccountButton } from "./Access";
import { Mark } from "@/components/Mark";
import { useEditor, Editor, Tool } from "./useEditor";
import { Canvas } from "./Canvas";
import { Inspector } from "./Inspector";
import { Layers } from "./Layers";
import { Field } from "./Controls";
import { Panels } from "./Panels";
import { load, choose, google } from "./media";
import { download } from "./output";
import { newLocal } from "./storage";
import {
  MousePointer2,
  Hand,
  Frame,
  Square,
  Circle,
  Minus,
  PenTool,
  Pencil,
  Type,
  MessageSquare,
  Image as Picture,
  ChevronDown,
  Play,
  Download,
  History,
  Undo2,
  Redo2,
  Menu,
  PanelLeft,
  PanelRight,
  Search,
  Share2,
  Component,
  MoreHorizontal as Ellipsis,
  HelpCircle,
  Command,
} from "lucide-react";
const tools: [Tool, string, string, typeof Square][] = [
  ["move", "Move", "v", MousePointer2],
  ["hand", "Hand", "h", Hand],
  ["frame", "Frame", "f", Frame],
  ["rect", "Rectangle", "r", Square],
  ["ellipse", "Ellipse", "o", Circle],
  ["line", "Line", "l", Minus],
  ["pen", "Pen", "p", PenTool],
  ["pencil", "Pencil", "shift+p", Pencil],
  ["text", "Text", "t", Type],
  ["comment", "Comment", "c", MessageSquare],
];
const extra: Tool[] = [
  "star",
  "polygon",
  "ring",
  "arrow",
  "arc",
  "pie",
  "section",
  "erase",
];
type Cmd = [string, string, () => void];
function commands(e: Editor): Cmd[] {
  const { n, nodes, ids, select, change, open } = e;
  const order = (delta: number) =>
    e.edit((d) => {
      const list = d.nodes
          .filter((v) => v.page === e.page.id && v.parent === n.parent)
          .sort((a, b) => a.order - b.order),
        i = list.findIndex((v) => v.id === n.id);
      list.splice(Math.max(0, i + delta), 0, ...list.splice(i, 1));
      list.forEach((v, i) => (v.order = i + 1));
    });
  const selected: Cmd[] = !n
    ? []
    : [
        ["Duplicate", "mod+d", () => e.duplicate()],
        ["Rename", "F2", e.rename],
        ["Copy", "mod+c", e.copy],
        [
          "Cut",
          "mod+x",
          () => {
            e.copy();
            e.remove();
          },
        ],
        ["Copy properties", "mod+shift+c", e.copyStyle],
        ["Paste properties", "mod+shift+v", e.pasteStyle],
        ["Group", "mod+g", () => e.group()],
        ["Ungroup", "mod+shift+g", e.ungroup],
        ["Frame selection", "mod+alt+g", () => e.group("frame")],
        [
          "Auto layout",
          "shift+a",
          () =>
            ids.length === 1 && ["frame", "group"].includes(n.kind)
              ? change({ layout: "horizontal" })
              : e.group("frame", true),
        ],
        ["Create component", "mod+alt+k", () => change({ main: true })],
        ["Hide or show", "mod+shift+h", () => change({ hidden: !n.hidden })],
        ["Lock or unlock", "mod+shift+l", () => change({ locked: !n.locked })],
        ["Zoom to selection", "shift+2", () => e.fit(e.selected)],
        ["Bring forward", "]", () => order(1)],
        ["Send backward", "[", () => order(-1)],
        ["Bring to front", "shift+]", () => order(20000)],
        ["Send to back", "shift+[", () => order(-20000)],
        [
          "Select same fill",
          "",
          () => select(nodes.filter((v) => v.fill === n.fill).map((v) => v.id)),
        ],
        [
          "Select parent",
          "shift+enter",
          () => {
            if (n.parent !== "root") select([n.parent]);
          },
        ],
        ["Delete", "delete", e.remove],
      ];
  const global: Cmd[] = [
    [
      "Save .enigma",
      "mod+s",
      () =>
        download(
          new Blob([JSON.stringify(e.doc)], { type: "application/json" }),
          e.doc.name + ".enigma"
        ),
    ],
    ["Studio tools", "", () => open("Studio tools")],
    ["Undo", "mod+z", () => e.undo()],
    ["Redo", "mod+shift+z", () => e.undo(true)],
    ["Paste", "mod+v", () => e.paste()],
    ["Paste in place", "mod+alt+v", () => e.paste(0)],
    [
      "Select all",
      "mod+a",
      () =>
        select(
          nodes
            .filter((v) => v.parent === "root" && !v.hidden && !e.locked(v))
            .map((v) => v.id)
        ),
    ],
    [
      "Invert selection",
      "mod+shift+i",
      () => select(nodes.filter((v) => !ids.includes(v.id)).map((v) => v.id)),
    ],
    [
      "Unlock all",
      "",
      () =>
        change(
          { locked: false },
          nodes.map((v) => v.id)
        ),
    ],
    [
      "Show all",
      "",
      () =>
        change(
          { hidden: false },
          nodes.map((v) => v.id)
        ),
    ],
    ["Fit page", "shift+1", () => e.fit()],
    ["Actual size", "shift+0", () => e.zoom(1)],
    ["Focus", "tab", () => e.setFocus(!e.focus)],
    [
      "Fullscreen",
      "",
      () =>
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen(),
    ],
    [
      "Eyedropper",
      "i",
      async () => {
        const Eye = (
          window as unknown as {
            EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
          }
        ).EyeDropper;
        if (Eye && n) {
          try {
            change({ fill: (await new Eye().open()).sRGBHex });
          } catch {}
        } else e.setTool("pick");
      },
    ],
    ["Commands", "mod+k", () => open("Commands")],
    ["New local document", "mod+alt+n", () => newLocal()],
    [
      "Place image or import",
      "mod+o",
      () => choose("image/*,.json,.enigma", (f) => load(e, f), e.notify),
    ],
    ["Export", "mod+shift+e", () => open("Export")],
  ];
  if (e.shared)
    global.push(
      ["Cursor chat", "/", () => open("Chat")],
      ["Reactions", "e", () => open("Reactions")]
    );
  const list: Cmd[] = [
    ...selected,
    ...global,
    ...tools.map(([k, name, key]): Cmd => [name, key, () => e.setTool(k)]),
    ...extra.map((k): Cmd => [k, "", () => e.setTool(k)]),
    ...[
      "Documents",
      "Share",
      "History",
      "Present",
      "Audit",
      "Perspective",
      "Motion",
      "Responsive",
      "Shortcuts",
    ].map((k): Cmd => [k, "", () => open(k)]),
  ];
  return list.map(([name, key, fn]) => [
    name,
    e.prefs.keys[name] || key.toLowerCase(),
    fn,
  ]);
}
function keyName(ev: KeyboardEvent) {
  const key = /^Digit/.test(ev.code)
    ? ev.code.slice(5)
    : ev.code === "BracketLeft"
      ? "["
      : ev.code === "BracketRight"
        ? "]"
        : ev.key.toLowerCase();
  return (
    (ev.metaKey || ev.ctrlKey ? "mod+" : "") +
    (ev.altKey ? "alt+" : "") +
    (ev.shiftKey ? "shift+" : "") +
    key
  );
}
export default function Studio() {
  const e = useEditor(),
    { doc, open, panel, n, select, ids, prefs, pref, focus } = e;
  const [position, place] = useState({ x: 0, y: 0 }),
    [query, search] = useState("");
  const [tour, showTour] = useState(
    () =>
      e.id === "local-workspace" &&
      !panel &&
      !localStorage.getItem("enigma:tour")
  );
  const endTour = useCallback(() => {
    showTour(false);
    localStorage.setItem("enigma:tour", "seen");
  }, []);
  const cmd = commands(e),
    popup = useRef<HTMLDivElement>(null);
  useEffect(() => {
    doc.nodes.forEach((v) => {
      if (v.font) google(v.font);
    });
  }, [doc.nodes]);
  useEffect(() => {
    search("");
  }, [panel]);
  useEffect(() => {
    if (e.shared && (e.role === "viewer" || !e.ready)) return;
    function key(ev: KeyboardEvent) {
      if (ev.defaultPrevented || ev.isComposing) return;
      if (ev.key === "Escape") {
        if (panel) open("");
        else if (focus) e.setFocus(false);
        else {
          select([]);
          e.setTool("move");
        }
        return;
      }
      if (
        (ev.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]"
        ) ||
        panel
      )
        return;
      if (ev.key === "Enter" && n) {
        const child = e.nodes.find((v) => v.parent === n.id);
        if (child) select([child.id]);
        else if (n.kind === "text") {
          const text = prompt("Edit text", n.text);
          if (text !== null) e.change({ text });
        }
        return;
      }
      if (ev.key.startsWith("Arrow") && n) {
        ev.preventDefault();
        const dx =
            ev.key === "ArrowLeft" ? -1 : ev.key === "ArrowRight" ? 1 : 0,
          dy = ev.key === "ArrowUp" ? -1 : ev.key === "ArrowDown" ? 1 : 0;
        e.edit((d) =>
          d.nodes.forEach((v) => {
            if (ids.includes(v.id) && !e.locked(v)) {
              v.x += dx * (ev.shiftKey ? 10 : 1);
              v.y += dy * (ev.shiftKey ? 10 : 1);
            }
          })
        );
        return;
      }
      const k = keyName(ev),
        action = cmd.find(
          (c) =>
            c[1] ===
            (k === "backspace" ? "delete" : k === "mod+y" ? "mod+shift+z" : k)
        );
      if (action) {
        if (k !== "mod+v") ev.preventDefault();
        if (k !== "mod+v") action[2]();
      }
    }
    function paste(ev: ClipboardEvent) {
      if (
        (ev.target as HTMLElement).closest(
          "input,textarea,[contenteditable]"
        ) ||
        panel
      )
        return;
      const f = ev.clipboardData?.files[0];
      if (f) load(e, f).catch((err) => e.notify(err.message));
      else e.paste();
    }
    function outside(ev: Event) {
      if (popup.current && !popup.current.contains(ev.target as Node)) open("");
    }
    window.addEventListener("keydown", key);
    window.addEventListener("paste", paste);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("paste", paste);
      window.removeEventListener("pointerdown", outside);
    };
  });
  const menu = (x: number, y: number) => {
    place({
      x: Math.min(x, innerWidth - 260),
      y: Math.min(y, innerHeight - 350),
    });
    open("Context");
  };
  const run = (c: Cmd) => {
    open("");
    c[2]();
  };
  const filtered = cmd.filter((c) =>
    (c[0] + " " + c[1]).toLowerCase().includes(query.toLowerCase())
  );
  function side(left: boolean) {
    const k = left ? "lw" : "rw";
    return (
      <aside
        className={left ? "leftbar" : "rightbar"}
        style={{ width: prefs[k] }}
      >
        <div
          className='grip'
          onPointerDown={(ev) =>
            ev.currentTarget.setPointerCapture(ev.pointerId)
          }
          onPointerMove={(ev) => {
            if (ev.currentTarget.hasPointerCapture(ev.pointerId))
              pref({
                [k]: Math.max(
                  206,
                  Math.min(440, left ? ev.clientX : innerWidth - ev.clientX)
                ),
              });
          }}
        />
        {left ? <Layers e={e} /> : <Inspector e={e} />}
      </aside>
    );
  }
  if (e.shared && !e.ready)
    return (
      <div className='studio gate'>
        <div className='dialog'>
          <h3>{e.status}</h3>
          {e.status === "Access required" && (
            <>
              <p>
                Sign in with the invited address and accept your invitation. If
                you have none, ask the owner to add you.
              </p>
              <Access e={e} />
            </>
          )}
          <a href='/editor'>Open local workspace</a>
        </div>
      </div>
    );
  if (e.shared && e.role === "viewer") return <Viewer e={e} />;
  return (
    <div
      className='studio'
      data-theme={prefs.theme}
      onDragOver={(ev) => ev.preventDefault()}
      onDrop={(ev) => {
        ev.preventDefault();
        const f = ev.dataTransfer.files[0];
        if (f) load(e, f).catch((err) => e.notify(err.message));
        const asset = doc.nodes.find(
          (v) => v.id === ev.dataTransfer.getData("asset")
        );
        if (asset) {
          const b = document.querySelector(".board")!.getBoundingClientRect();
          if (asset.main)
            e.instance(asset, {
              x: (ev.clientX - b.x - e.cam.x) / e.cam.z,
              y: (ev.clientY - b.y - e.cam.y) / e.cam.z,
            });
          else e.duplicate(doc.nodes, [asset.id]);
        }
      }}
    >
      {!focus && (
        <header>
          <a href='/' title='Enigma home'>
            <Mark />
          </a>
          <button
            title='Documents and settings'
            onClick={() => open("Documents")}
          >
            <Menu />
          </button>
          <button
            title='Layers panel'
            onClick={() => pref({ left: !prefs.left })}
          >
            <PanelLeft />
          </button>
          <div className='title'>
            <Field
              label='Document name'
              value={doc.name}
              set={(name) =>
                e.edit((d) => {
                  d.name = name || "Untitled";
                })
              }
            />
            <span>/</span>
            <button
              onClick={() => {
                pref({ left: true });
                e.setLeft("Layers");
              }}
            >
              {e.page.name}
            </button>
          </div>
          <small className='status'>{e.status}</small>
          <div className='grow' />
          <button
            className='accountBtn'
            title='Open Studio tools'
            onClick={() => open("Studio tools")}
          >
            Studio tools
          </button>
          <button title='Commands · Ctrl K' onClick={() => open("Commands")}>
            <Search />
          </button>
          <button title='Undo' disabled={!e.canUndo} onClick={() => e.undo()}>
            <Undo2 />
          </button>
          <button
            title='Redo'
            disabled={!e.canRedo}
            onClick={() => e.undo(true)}
          >
            <Redo2 />
          </button>
          <button title='History' onClick={() => open("History")}>
            <History />
          </button>
          {e.shared && (
            <span className='presence'>{1 + e.peers.length} online</span>
          )}
          <AccountButton e={e} />
          <button title='Share' onClick={() => open("Share")}>
            <Share2 />
            <span>Share</span>
          </button>
          <button title='Present' onClick={() => open("Present")}>
            <Play />
          </button>
          <button
            className='primary'
            title='Export'
            onClick={() => open("Export")}
          >
            <Download />
            <span>Export</span>
          </button>
          <button
            title='Inspector panel'
            onClick={() => pref({ right: !prefs.right })}
          >
            <PanelRight />
          </button>
        </header>
      )}
      {!e.ready ? (
        <div className='waiting'>
          <strong>{e.status}</strong>
          <button onClick={() => location.assign("/editor")}>
            Open local workspace
          </button>
        </div>
      ) : (
        <div className='work'>
          {!focus && prefs.left && side(true)}
          <div className='center'>
            <Canvas e={e} menu={menu} />
            {!focus && (
              <>
                {!e.nodes.length && e.tool === "move" && (
                  <div className='intro'>
                    <Mark />
                    <h2>Start with a frame</h2>
                    <p>Draw anywhere with F or choose a size.</p>
                    <div className='row'>
                      <button
                        onClick={() => {
                          const v = e.create("frame", {
                            name: "Mobile",
                            w: 390,
                            h: 844,
                            clip: true,
                          });
                          e.fit([v]);
                        }}
                      >
                        Mobile
                      </button>
                      <button
                        onClick={() => {
                          const v = e.create("frame", {
                            name: "Desktop",
                            w: 1440,
                            h: 900,
                            clip: true,
                          });
                          e.fit([v]);
                        }}
                      >
                        Desktop
                      </button>
                      <button onClick={() => open("Commands")}>
                        <Command /> K
                      </button>
                    </div>
                  </div>
                )}
                <div className='dock toolbar'>
                  {tools.map(([k, name, key, Icon]) => (
                    <div key={k}>
                      <button
                        title={name + " · " + key.toUpperCase()}
                        className={e.tool === k ? "chosen" : ""}
                        onClick={() => e.setTool(k)}
                      >
                        <Icon />
                      </button>
                      {k === "rect" && (
                        <button
                          title='More shapes'
                          onClick={() => open("Shapes")}
                        >
                          <ChevronDown />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    title='Place image or import'
                    onClick={() =>
                      choose(
                        "image/*,.json,.enigma",
                        (f) => load(e, f),
                        e.notify
                      )
                    }
                  >
                    <Picture />
                  </button>
                  <button
                    title='Assets'
                    onClick={() => {
                      pref({ left: true });
                      e.setLeft("Assets");
                    }}
                  >
                    <Component />
                  </button>
                  <button title='All commands' onClick={() => open("Commands")}>
                    <Ellipsis />
                  </button>
                </div>
                {panel === "Shapes" && (
                  <div className='popover shapes' ref={popup}>
                    {extra.map((k) => (
                      <button
                        key={k}
                        onClick={() => {
                          e.setTool(k);
                          open("");
                        }}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  className='help'
                  title='Keyboard shortcuts'
                  onClick={() => open("Shortcuts")}
                >
                  <HelpCircle />
                </button>
              </>
            )}
          </div>
          {!focus && prefs.right && side(false)}
        </div>
      )}
      {focus && (
        <button className='restore' onClick={() => e.setFocus(false)}>
          Restore UI · Tab
        </button>
      )}
      {e.ready && tour && !focus && !panel && <QuickTour close={endTour} />}
      {panel === "Context" && (
        <div
          ref={popup}
          className='popover context'
          style={{ left: position.x, top: position.y }}
        >
          {cmd.map((c) => (
            <button key={c[0]} onClick={() => run(c)}>
              {c[0]}
              <small>{c[1]}</small>
            </button>
          ))}
        </div>
      )}
      {["Commands", "Shortcuts"].includes(panel) && (
        <div className='veil' onMouseDown={() => open("")}>
          <div
            role='dialog'
            className='dialog palette'
            onMouseDown={(ev) => ev.stopPropagation()}
          >
            <input
              autoFocus
              value={query}
              onChange={(ev) => search(ev.target.value)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" && filtered[0]) run(filtered[0]);
              }}
              placeholder='Search commands and shortcuts…'
            />
            {panel === "Shortcuts" && (
              <button
                onClick={() => {
                  open("");
                  showTour(true);
                }}
              >
                Replay quick tour
              </button>
            )}
            {panel === "Shortcuts" && (
              <p>
                Click a shortcut to change it. Use mod for Ctrl or ⌘. Space
                drags the canvas, Alt measures, Shift nudges by 10.
              </p>
            )}
            {filtered.map((c) => (
              <button
                key={c[0]}
                onClick={() => {
                  if (panel === "Commands") return run(c);
                  const v = prompt("Shortcut for " + c[0], c[1])?.toLowerCase();
                  if (v && !cmd.some((a) => a[1] === v))
                    pref({ keys: { ...prefs.keys, [c[0]]: v } });
                }}
              >
                {c[0]}
                <kbd>{c[1] || "—"}</kbd>
              </button>
            ))}
          </div>
        </div>
      )}
      {panel &&
        !["Shapes", "Context", "Chat", "Commands", "Shortcuts"].includes(
          panel
        ) &&
        e.ready && <Panels e={e} />}
      {e.message && (
        <div className='toast' role='status'>
          {e.message}
        </div>
      )}
    </div>
  );
}
