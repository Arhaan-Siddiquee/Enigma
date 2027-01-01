import { Creative } from "./CreativePanel";
import { useCallback, useEffect, useState, lazy, Suspense } from "react";
import { auth } from "./Access";
import type { Editor } from "./useEditor";
import {
  bounds,
  Doc,
  make,
  N,
  parse,
  uid,
  world,
  cloneNodes,
  family,
} from "./model";
import { request } from "./cloud";
import { Scene } from "./Scene";
import { layout } from "./layout";
import { simulate } from "./tools";
import type { analyze } from "../lib/assist";
import { reconstruct } from "./media";
import { shape, texture } from "./geometry";
const Model = lazy(() => import("./ModelPanel"));
type Props = { e: Editor };
type Version = { id: string; label: string; created: string };
export function CloudVersions({
  e,
  choose,
}: Props & { choose: (v: { label: string; time: number; doc: Doc }) => void }) {
  const id = e.id.slice(6),
    [versions, set] = useState<Version[]>([]),
    [error, report] = useState("");
  const load = useCallback(
    (label?: string) => {
      request<{ versions: Version[] }>(label ? "checkpoint" : "versions", {
        id,
        label,
      })
        .then((r) => {
          set(r.versions);
          report("");
        })
        .catch((err) => report(err.message));
    },
    [id]
  );
  useEffect(() => {
    load();
  }, [load]);
  return (
    <section>
      <h4>Cloud history · last 10 versions</h4>
      <p>All invited editors can access these versions.</p>
      <button
        className='primary'
        disabled={e.status !== "Synced"}
        onClick={() => {
          const label = prompt("Name this cloud version")?.trim();
          if (label) load(label);
        }}
      >
        Save cloud version
      </button>
      {versions.map((v) => (
        <button
          key={v.id}
          onClick={() =>
            request<{ doc: Doc }>("version", { id, version: v.id })
              .then((r) =>
                choose({
                  doc: parse(r.doc),
                  label: v.label,
                  time: Date.parse(v.created),
                })
              )
              .catch((err) => report(err.message))
          }
        >
          {v.label} · {new Date(v.created).toLocaleString()}
        </button>
      ))}
      {error}
    </section>
  );
}
export function Comparison({
  e,
  other,
  changes,
}: Props & { other: Doc; changes: string[] }) {
  const [page, set] = useState(e.page.id);
  const sets = [other, e.doc].map((d) =>
    d.nodes.filter((n) => n.page === page)
  );
  const b = bounds(sets.flat().filter((n) => n.parent === "root"));
  return (
    <>
      <select
        aria-label='Compare page'
        value={page}
        onChange={(ev) => set(ev.target.value)}
      >
        {[
          ...new Map(
            [...other.pages, ...e.doc.pages].map((p) => [p.id, p])
          ).values(),
        ].map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <div className='comparison'>
        {sets.map((nodes, i) => (
          <div key={i}>
            {i ? "Current" : "Checkpoint"}
            <svg viewBox={[b.x - 12, b.y - 12, b.w + 24, b.h + 24].join(" ")}>
              <Scene nodes={nodes} />
              {nodes
                .filter((n) => changes.includes(n.id))
                .slice(0, 200)
                .map((n) => (
                  <rect
                    key={n.id}
                    {...world(nodes, n)}
                    stroke={i ? "#ff6329" : "#3edac7"}
                    fill='none'
                    strokeWidth='2'
                    vectorEffect='non-scaling-stroke'
                  />
                ))}
            </svg>
          </div>
        ))}
      </div>
    </>
  );
}
const tabs = [
  "Workspace",
  "Materials",
  "Warp & blend",
  "Typography",
  "Motion nodes",
  "Curve & path",
  "Particles",
  "Shader",
  "Prototype",
  "Breakpoints",
  "Mesh",
  "Network",
  "Physics",
  "3D",
  "Assistant",
  "Versions",
];
export function StudioTools({ e }: Props) {
  const [tab, set] = useState("Workspace");
  return (
    <div className='labs'>
      <nav>
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={t === tab}
            onClick={() => (t === "Versions" ? e.open("History") : set(t))}
          >
            {t}
          </button>
        ))}
      </nav>
      <section key={tab}>
        {tabs.slice(1, 9).includes(tab) ? (
          <Creative tab={tab} e={e} />
        ) : tab === "Workspace" ? (
          <Workspace e={e} />
        ) : tab === "Breakpoints" ? (
          <Breakpoints e={e} />
        ) : tab === "Mesh" ? (
          <Mesh e={e} />
        ) : tab === "Network" ? (
          <Network e={e} />
        ) : tab === "Physics" ? (
          <Physics e={e} />
        ) : tab === "3D" ? (
          <Suspense fallback='Loading scene…'>
            <Model e={e} />
          </Suspense>
        ) : (
          <Assistant e={e} />
        )}
      </section>
    </div>
  );
}
function Workspace({ e }: Props) {
  const [team, T] = useState(e.doc.workspace || ""),
    [folder, F] = useState(e.page.folder || "Design"),
    [name, Nm] = useState("");
  return (
    <>
      <h3>Team workspace</h3>
      <p>
        Projects are pages in this file. All projects share a component library,
        styles and the same permissions. Invite people with Share.
      </p>
      <div className='row'>
        <input
          placeholder='Workspace name'
          value={team}
          maxLength={100}
          onChange={(ev) => T(ev.target.value)}
        />
        <button
          disabled={!team.trim()}
          onClick={() =>
            e.edit((d) => {
              d.workspace = team.trim();
              d.name = team.trim();
            })
          }
        >
          Rename workspace
        </button>
        <button className='primary' onClick={() => e.open("Share")}>
          {e.shared ? "Manage team" : "Create private copy"}
        </button>
      </div>
      <div className='row'>
        <input
          aria-label='Folder'
          value={folder}
          maxLength={100}
          onChange={(ev) => F(ev.target.value)}
        />
        <input
          placeholder='Project name'
          maxLength={100}
          value={name}
          onChange={(ev) => Nm(ev.target.value)}
        />
        <button
          disabled={!name.trim() || e.doc.pages.length >= 100}
          onClick={() => {
            e.edit((d) =>
              d.pages.push({
                id: uid(),
                name: name.trim(),
                guides: [],
                folder: folder.trim(),
              })
            );
            Nm("");
          }}
        >
          New project
        </button>
      </div>
      {[...new Set(e.doc.pages.map((p) => p.folder || "Unfiled"))].map((f) => (
        <section key={f}>
          <h4>{f}</h4>
          {e.doc.pages
            .filter((p) => (p.folder || "Unfiled") === f)
            .map((p) => (
              <div key={p.id} className='spread'>
                <button
                  onClick={() => {
                    e.go(p.id);
                    e.open("");
                  }}
                >
                  {p.name} ↗
                </button>
                <button
                  onClick={() =>
                    e.edit((d) => {
                      d.pages.find((v) => v.id === p.id)!.folder =
                        folder.trim();
                    })
                  }
                >
                  Move to {folder || "Unfiled"}
                </button>
              </div>
            ))}
        </section>
      ))}
      <button
        onClick={() => {
          e.setLeft("Assets");
          e.pref({ left: true });
          e.open("");
        }}
      >
        Shared assets
      </button>
    </>
  );
}
function Breakpoints({ e }: Props) {
  const [widths, W] = useState([390, 768, 1280]),
    n = e.n;
  if (n?.kind !== "frame")
    return (
      <>
        Select a frame first. Its auto layout and constraints control each size.
      </>
    );
  const variants = widths.map((w) => {
    const d = structuredClone(e.doc);
    d.nodes.find((v) => v.id === n.id)!.w = w;
    return layout(d, e.doc);
  });
  return (
    <>
      <h3>Linked widths</h3>
      <p>
        Pick a source frame. All three previews follow it. Created instances
        share content and keep their own width.
      </p>
      <div className='sizes'>
        {variants.map((v, i) => (
          <label key={i}>
            {["Phone", "Tablet", "Desktop"][i]} · {widths[i]} px
            <input
              type='range'
              min={240}
              max={1920}
              value={widths[i]}
              onChange={(ev) =>
                W(widths.map((w, j) => (j === i ? +ev.target.value : w)))
              }
            />
            <svg viewBox={[n.x, n.y, widths[i], n.h].join(" ")}>
              <Scene nodes={v.nodes} root={n.id} />
            </svg>
          </label>
        ))}
      </div>
      <button
        className='primary'
        disabled={!!n.instance || e.locked(n)}
        onClick={() => {
          const box = world(e.nodes, n);
          let x = box.x + box.w + 48;
          e.edit((d) => {
            d.nodes.find((v) => v.id === n.id)!.main = true;
            variants.forEach((v, i) => {
              const copies = cloneNodes(v.nodes, [n.id], 0);
              const ids = family(v.nodes, [n.id]);
              const sources = v.nodes.filter((s) => ids.has(s.id));
              copies.forEach((c, j) => {
                const src = sources[j];
                c.instance = src.id;
                c.main = false;
                c.overrides = src.id === n.id ? ["w"] : ["x", "y", "w", "h"];
                if (src.id === n.id) {
                  c.parent = "root";
                  c.name = n.name + " · " + widths[i];
                  c.x = x;
                  c.y = box.y;
                  x += widths[i] + 48;
                }
                d.nodes.push(c);
              });
            });
          });
          e.open("");
        }}
      >
        Create linked frames
      </button>
    </>
  );
}
function Physics({ e }: Props) {
  const [gravity, G] = useState(1400),
    [bounce, B] = useState(0.72),
    [velocity, V] = useState(70),
    [distance, D] = useState(240),
    [elastic, S] = useState(false);
  const list = e.selected.filter((v) => !e.locked(v));
  if (
    !list.length ||
    list.length > 32 ||
    list.some((v) => v.parent !== list[0].parent)
  )
    return <>Select up to 32 unlocked siblings to animate.</>;
  const floor = Math.max(...list.map((n) => n.y + n.h)) + distance;
  return (
    <>
      <h3>Physics → motion timeline</h3>
      <p>
        Bake 2.5 seconds of motion. Gravity uses vertical collisions between
        layer bounds. Existing keys on selected layers will be replaced.
      </p>
      <select
        value={elastic ? "spring" : "gravity"}
        onChange={(ev) => S(ev.target.value === "spring")}
      >
        <option value='gravity'>Gravity & collisions</option>
        <option value='spring'>Spring</option>
      </select>
      {(
        [
          ["Drop", distance, D, 0, 800],
          ["Gravity", gravity, G, 100, 3000],
          [
            "Bounce %",
            Math.round(bounce * 100),
            (x: number) => B(x / 100),
            0,
            100,
          ],
          ["Horizontal velocity", velocity, V, -500, 500],
        ] as const
      ).map(([name, value, set, min, max]) =>
        elastic && name === "Gravity" ? null : (
          <label key={name}>
            {name} · {value}
            <input
              type='range'
              min={min}
              max={max}
              value={value}
              onChange={(ev) => set(+ev.target.value)}
            />
          </label>
        )
      )}
      <button
        className='primary'
        onClick={() => {
          const result = simulate(
            list,
            floor,
            gravity,
            bounce,
            velocity,
            elastic
          );
          e.edit((d) => {
            for (const { n, keys } of result) {
              const v = d.nodes.find((v) => v.id === n.id)!;
              v.keys = keys;
              if (v.instance)
                v.overrides = [...new Set([...(v.overrides || []), "keys"])];
            }
          });
          e.open("Motion");
        }}
      >
        Bake & preview
      </button>
    </>
  );
}
function Mesh({ e }: Props) {
  const n = e.n,
    [points, P] = useState(
      n?.gradient === "mesh" && n.stops
        ? n.stops
        : ["#ff5b17", "#ffe886", "#3021ca", "#e353fb"].map((color, i) => ({
            x: 0.15 + 0.7 * (i % 2),
            y: i < 2 ? 0.15 : 0.85,
            at: i / 3,
            alpha: 1,
            color,
          }))
    ),
    [active, A] = useState(0);
  if (!n) return <>Select a shape for mesh paint.</>;
  const src = texture({ ...n, gradient: "mesh", stops: points }, true);
  const update = (v: Partial<(typeof points)[number]>) =>
    P(points.map((p, i) => (i === active ? { ...p, ...v } : p)));
  return (
    <>
      <h3>Mesh gradient</h3>
      <p>
        Drag a color point or add another. Select a point to edit its color.
      </p>
      <div className='meshPad' style={{ backgroundImage: "url(" + src + ")" }}>
        {points.map((p, i) => (
          <button
            key={i}
            aria-label={"Point " + (i + 1)}
            style={{
              left: p.x * 100 + "%",
              top: p.y * 100 + "%",
              background: p.color,
              outline: i === active ? "3px solid black" : "",
            }}
            onPointerDown={(ev) => {
              A(i);
              ev.currentTarget.setPointerCapture(ev.pointerId);
            }}
            onPointerMove={(ev) => {
              if (!ev.currentTarget.hasPointerCapture(ev.pointerId)) return;
              const b = ev.currentTarget.parentElement!.getBoundingClientRect();
              const cap = (x: number) => Math.min(1, Math.max(0, x));
              update({
                x: cap((ev.clientX - b.x) / b.width),
                y: cap((ev.clientY - b.y) / b.height),
              });
            }}
            onClick={() => A(i)}
          />
        ))}
      </div>
      <div className='row'>
        <input
          type='color'
          aria-label='Point color'
          value={points[active].color}
          onChange={(ev) => update({ color: ev.target.value })}
        />
        <button
          disabled={points.length === 16}
          onClick={() => {
            A(points.length);
            P([
              ...points,
              { x: 0.5, y: 0.5, color: "#ffffff", alpha: 1, at: 0.5 },
            ]);
          }}
        >
          Add point
        </button>
        <button
          disabled={points.length <= 2}
          onClick={() => {
            P(points.filter((_, i) => i !== active));
            A(0);
          }}
        >
          Remove point
        </button>
        <button
          className='primary'
          onClick={() => {
            e.change({ gradient: "mesh", stops: points, alpha: 1 });
            e.open("");
          }}
        >
          Apply mesh
        </button>
      </div>
    </>
  );
}
function Network({ e }: Props) {
  const n = e.n?.edges ? e.n : null,
    [points, P] = useState(n?.points || []),
    [edges, E] = useState<NonNullable<N["edges"]>>(n?.edges || []),
    [active, A] = useState(-1);
  const w = n?.w || 600,
    h = n?.h || 340;
  const draft = make(
    "path",
    e.page.id,
    e.center.x - w / 2,
    e.center.y - h / 2,
    { name: "Vector network", points, edges, w, h, stroke: "#ff692f" }
  );
  function link(i: number) {
    if (
      active >= 0 &&
      i !== active &&
      !edges.some((pair) => pair.includes(active) && pair.includes(i))
    )
      E([...edges, [active, i]]);
    A(i);
  }
  return (
    <>
      <h3>Vector network</h3>
      <p>
        Click to draw. Start a branch, then pick an existing joint and extend
        it. Drag joints to move every connected edge.
      </p>
      <svg
        className='nets'
        viewBox={"0 0 " + w + " " + h}
        preserveAspectRatio='none'
        onPointerDown={(ev) => {
          const b = ev.currentTarget.getBoundingClientRect();
          P([
            ...points,
            {
              x: (w * (ev.clientX - b.x)) / b.width,
              y: (h * (ev.clientY - b.y)) / b.height,
            },
          ]);
          link(points.length);
        }}
      >
        <path
          d={shape(draft)}
          fill='none'
          stroke='#ff692f'
          strokeWidth='3'
          pointerEvents='none'
        />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={w / 90}
            fill={active === i ? "orange" : "white"}
            onPointerDown={(ev) => {
              ev.stopPropagation();
              ev.currentTarget.setPointerCapture(ev.pointerId);
              link(i);
            }}
            onPointerMove={(ev) => {
              if (!ev.currentTarget.hasPointerCapture(ev.pointerId)) return;
              const b =
                ev.currentTarget.ownerSVGElement!.getBoundingClientRect();
              P(
                points.map((q, j) =>
                  j === i
                    ? {
                        x: (w * (ev.clientX - b.x)) / b.width,
                        y: (h * (ev.clientY - b.y)) / b.height,
                      }
                    : q
                )
              );
            }}
          />
        ))}
      </svg>
      <button onClick={() => A(-1)}>Start branch</button>
      <button onClick={() => E(edges.slice(0, -1))}>Undo edge</button>
      <button
        onClick={() => {
          A(-1);
          P([]);
          E([]);
        }}
      >
        Clear
      </button>
      <button
        className='primary'
        disabled={!edges.length}
        onClick={() => {
          if (n) e.change({ points, edges });
          else e.add([draft]);
          e.open("");
        }}
      >
        Save network
      </button>
    </>
  );
}
function Assistant({ e }: Props) {
  const { data } = auth.useSession(),
    [report, R] = useState<
      ReturnType<typeof analyze> & { remaining: number }
    >(),
    [busy, B] = useState(false),
    [msg, M] = useState("");
  if (!data?.user.emailVerified)
    return (
      <>
        <p>Sign in with a verified account to use the assistant.</p>
        <button className='primary' onClick={() => e.open("Account")}>
          Sign in
        </button>
      </>
    );
  async function run(image = false) {
    B(true);
    M("");
    try {
      const nodes = image
        ? []
        : e.nodes
            .filter((n) => !n.hidden)
            .slice(-300)
            .map(({ x, y, w, h, kind, parent, id, fill, fontSize }) => ({
              x,
              y,
              w,
              h,
              kind,
              parent,
              id,
              fill,
              fontSize,
            }));
      const result = await request<NonNullable<typeof report>>("assist", {
        nodes,
      });
      if (image) {
        const layers = await reconstruct(e.n, M);
        if (!layers.length) throw Error("No regions detected");
        e.add(layers);
        e.open("");
      } else R(result);
    } catch (err) {
      M(String(err));
    } finally {
      B(false);
    }
  }
  const suggestion = report?.suggestion,
    src = e.by.get(suggestion?.source || "");
  return (
    <>
      <h3>Design assistant</h3>
      <p>
        30 actions daily. Analyze sends geometry and colors for the last 300
        visible layers to Enigma. Suggestions learn from preceding siblings.
        Screenshot recognition runs locally.
      </p>
      <button disabled={busy} onClick={() => run()}>
        Analyze layout
      </button>
      <button
        disabled={busy || e.n?.kind !== "image"}
        onClick={() => run(true)}
      >
        Convert selected screenshot
      </button>
      <p>
        {busy ? "Working… " : ""}
        {msg}
      </p>
      {report && (
        <>
          <h4>
            {report.remaining} actions left · {report.issues.length} findings
          </h4>
          {src && suggestion && (
            <button
              className='primary'
              onClick={() => {
                const list = cloneNodes(e.nodes, [src.id], 0);
                Object.assign(list.find((v) => v.parent === src.parent)!, {
                  x: suggestion.x,
                  y: suggestion.y,
                });
                e.add(list);
                e.open("");
              }}
            >
              Insert suggested {src.name} at {Math.round(suggestion.x)},{" "}
              {Math.round(suggestion.y)}
            </button>
          )}
          {report.issues.map(({ id, problem, fix }, i) => (
            <div className='spread' key={i}>
              {e.by.get(id)?.name} · {problem}
              <button
                onClick={() => {
                  e.change(fix, [id]);
                  R({
                    ...report,
                    issues: report.issues.filter((_, j) => j !== i),
                  });
                }}
              >
                Apply fix
              </button>
            </div>
          ))}
        </>
      )}
    </>
  );
}
