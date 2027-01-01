import { useState } from "react";
import type { Editor } from "./useEditor";
import { type N, uid, transform } from "./model";
import { effects, signals, operations, outputs, easing } from "./creative";
import { interpolate } from "./animation";
import { Scene } from "./Scene";
import { shape } from "./geometry";
import { Shader } from "./Shader";

export function Creative({ tab, e }: { tab: string; e: Editor }) {
  const { n } = e,
    [count, C] = useState(6),
    [path, P] = useState(""),
    [url, U] = useState(n?.feed?.url || ""),
    [query, Q] = useState(n?.feed?.path || "");
  if (tab === "Shader") return <Shader e={e} />;
  if (!n)
    return (
      <>
        <h3>{tab}</h3>Select a layer on the canvas first.
      </>
    );
  if (e.locked(n)) return <>Unlock this layer before editing.</>;
  const set = (p: Partial<N>) => e.change(p, [n.id]);
  const slider = (
    label: string,
    value: number,
    change: (v: number) => void,
    min = 0,
    max = 100,
    step = 1
  ) => (
    <label>
      {label} · {value}
      <input
        aria-label={label}
        type='range'
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(ev) => change(+ev.target.value)}
      />
    </label>
  );
  function pick<T extends string>(
    label: string,
    items: readonly T[],
    value: string,
    change: (v: T) => void
  ) {
    return (
      <label>
        {label}
        <select
          aria-label={label}
          value={value}
          onChange={(ev) => change(ev.target.value as T)}
        >
          {items.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
    );
  }
  const field = (label: string, value: string, change: (v: string) => void) => (
    <label>
      {label}
      <input
        maxLength={128}
        aria-label={label}
        value={value}
        onChange={(ev) => change(ev.target.value)}
      />
    </label>
  );
  const preview = (
    <svg
      className='sample'
      viewBox={[-n.w * 0.2, -n.h * 0.2, n.w * 1.4, n.h * 1.4].join(" ")}
    >
      <Scene
        nodes={e.nodes.map((v) => (v === n ? { ...n, x: 0, y: 0 } : v))}
        root={n.id}
      />
    </svg>
  );
  const present = (
    <button className='primary' onClick={() => e.open("Present")}>
      Run presentation
    </button>
  );
  if (tab === "Materials") {
    const list = n.effects || [];
    return (
      <>
        {preview}
        <h3>Liquid glass</h3>
        <p>
          Place over artwork. Refraction depends on browser backdrop filter
          support.
        </p>
        <button
          onClick={() =>
            set({ glass: 4, refraction: 25, alpha: 0.09, light: 135 })
          }
        >
          Glass preset
        </button>
        {slider("Frost", n.glass || 0, (glass) => set({ glass }), 0, 30)}
        {slider(
          "Refraction",
          n.refraction || 0,
          (refraction) => set({ refraction }),
          0,
          80
        )}
        <h3>Procedural texture</h3>
        <div className='row'>
          {pick(
            "Texture",
            [
              "none",
              "marble",
              "metal",
              "fabric",
              "grain",
              "clouds",
              "organic",
              "paper",
              "fractal",
            ] as const,
            n.texture || "none",
            (texture) => set({ texture, intensity: 0.5 })
          )}
          <input
            type='color'
            aria-label='Texture color'
            value={n.ink || "#000000"}
            onChange={(ev) => set({ ink: ev.target.value })}
          />
          <button
            onClick={() => set({ seed: Math.floor(Math.random() * 999999) })}
          >
            Reseed
          </button>
        </div>
        {slider(
          "Tile size",
          n.scale || 100,
          (scale) => set({ scale }),
          10,
          500
        )}
        {slider(
          "Mix",
          n.intensity ?? 0.5,
          (intensity) => set({ intensity }),
          0,
          1,
          0.01
        )}
        <h3>Effect stack</h3>
        <div className='row'>
          {effects.map((type) => (
            <button
              key={type}
              disabled={list.length >= 12}
              onClick={() =>
                set({
                  effects: [
                    ...list,
                    {
                      type,
                      on: true,
                      value:
                        type === "blur"
                          ? 3
                          : ["contrast", "brightness", "saturate"].includes(
                                type
                              )
                            ? 125
                            : 45,
                    },
                  ],
                })
              }
            >
              + {type}
            </button>
          ))}
        </div>
        {list.map((f, i) => (
          <div className='row' key={i}>
            <button
              aria-pressed={f.on}
              onClick={() =>
                set({
                  effects: list.map((v, j) =>
                    i === j ? { ...v, on: !v.on } : v
                  ),
                })
              }
            >
              {f.on ? "On" : "Off"}
            </button>
            {slider(
              f.type,
              f.value,
              (value) =>
                set({
                  effects: list.map((v, j) => (i === j ? { ...v, value } : v)),
                }),
              0,
              f.type === "blur" ? 50 : 360
            )}
            <button
              disabled={!i}
              onClick={() => {
                const next = list.slice();
                next.splice(i - 1, 0, ...next.splice(i, 1));
                set({ effects: next });
              }}
            >
              Move up
            </button>
            <button
              onClick={() => set({ effects: list.filter((_, j) => i !== j) })}
            >
              Remove
            </button>
          </div>
        ))}
      </>
    );
  }
  if (tab === "Typography") {
    const a = n.axes || {
      weight: n.weight || 400,
      width: 100,
      optical: 24,
      kern: true,
      liga: true,
      numbers: false,
    };
    if (n.kind !== "text")
      return (
        <>
          Select text. Load a variable font in Typography to use its supported
          axes.
        </>
      );
    return (
      <>
        {preview}
        <h3>Variable type</h3>
        <p>Available variation ranges depend on the loaded font.</p>
        {slider(
          "Weight",
          a.weight,
          (weight) => set({ axes: { ...a, weight }, weight }),
          100,
          900
        )}
        {slider(
          "Width",
          a.width,
          (width) => set({ axes: { ...a, width } }),
          50,
          200
        )}
        {slider(
          "Optical size",
          a.optical,
          (optical) => set({ axes: { ...a, optical } }),
          6,
          144
        )}
        {slider(
          "Tracking",
          n.spacing || 0,
          (spacing) => set({ spacing }),
          -10,
          40,
          0.1
        )}
        {(["kern", "liga", "numbers"] as const).map((key, i) => (
          <button
            key={key}
            aria-pressed={a[key]}
            onClick={() => set({ axes: { ...a, [key]: !a[key] } })}
          >
            {["Kerning", "Ligatures", "Tabular numbers"][i]}
          </button>
        ))}
      </>
    );
  }
  if (tab === "Warp & blend" || tab === "Curve & path") {
    const warp = tab === "Warp & blend";
    const pts: NonNullable<N["warp"]> = warp
      ? n.warp?.slice() || [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]
      : [
          [n.curve?.[0] ?? 0.25, n.curve?.[1] ?? 0.1],
          [n.curve?.[2] ?? 0.75, n.curve?.[3] ?? 1],
        ];
    const other = e.selected[1];
    const paths = e.nodes.filter(
      (v) =>
        v.id !== n.id &&
        v.parent === n.parent &&
        ["line", "path", "ellipse", "rect"].includes(v.kind)
    );
    const chosen = paths.find((v) => v.id === path) || paths[0];
    return (
      <>
        <h3>{warp ? "Drag the corners" : "Drag the easing handles"}</h3>
        <svg className='controlPad' viewBox='-20 -20 140 140'>
          {warp ? (
            <g transform={"scale(" + 100 / n.w + " " + 100 / n.h + ")"}>
              <Scene
                nodes={e.nodes.map((v) => (v === n ? { ...v, x: 0, y: 0 } : v))}
                root={n.id}
              />
            </g>
          ) : (
            <>
              <path
                d={
                  "M0 100 C" +
                  pts
                    .map(([x, y]) => x * 100 + " " + (100 - y * 100))
                    .join(" ") +
                  " 100 0"
                }
                stroke='#ff6925'
                fill='none'
              />
              {pts.map(([x, y], i) => (
                <line
                  key={i}
                  x1={i * 100}
                  y1={100 - i * 100}
                  x2={x * 100}
                  y2={100 - y * 100}
                  stroke='#aaa'
                />
              ))}
            </>
          )}
          {pts.map(([x, y], i) => (
            <circle
              key={i}
              r='3.2'
              fill='white'
              stroke='#ff6200'
              cx={100 * x}
              cy={100 * (warp ? y : 1 - y)}
              onPointerDown={(ev) =>
                ev.currentTarget.setPointerCapture(ev.pointerId)
              }
              onPointerMove={(ev) => {
                const c = ev.currentTarget;
                if (!c.hasPointerCapture(ev.pointerId)) return;
                const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(
                  c.ownerSVGElement!.getScreenCTM()!.inverse()
                );
                const cap = (v: number) =>
                  Math.max(warp ? -0.15 : 0, Math.min(warp ? 1.15 : 1, v));
                pts[i] = [
                  cap(p.x / 100),
                  cap(warp ? p.y / 100 : 1 - p.y / 100),
                ];
                if (warp) set({ warp: pts.slice() });
                else set({ curve: [...pts[0], ...pts[1]] });
              }}
            />
          ))}
        </svg>
        <button
          onClick={() => set(warp ? { warp: undefined } : { curve: undefined })}
        >
          Reset handles
        </button>
        {!warp && (
          <>
            <p>Velocity over time</p>
            <svg
              height='60'
              width='100%'
              viewBox='0 0 100 40'
              preserveAspectRatio='none'
            >
              <polyline
                stroke='#ff7229'
                strokeWidth='1.5'
                fill='none'
                points={Array.from(
                  { length: 100 },
                  (_, i) =>
                    i +
                    "," +
                    Math.max(
                      1,
                      38 -
                        1000 *
                          (easing((i + 1) / 100, n.curve) -
                            easing(i / 100, n.curve))
                    )
                ).join(" ")}
              />
            </svg>
          </>
        )}
        {warp ? (
          <>
            {slider("Blend steps", count, C, 1, 40)}
            <button
              className='primary'
              disabled={!other || other.parent !== n.parent}
              onClick={() => {
                e.add(
                  Array.from({ length: count }, (_, i) => ({
                    ...interpolate(n, other, (i + 1) / (count + 1)),
                    id: uid(),
                    name: "Blend " + (i + 1),
                    instance: undefined,
                    main: false,
                  }))
                );
                e.open("");
              }}
            >
              Blend two siblings
            </button>
            <p>
              Interpolates position, size, angle, opacity, corner radius and
              fill.
            </p>
          </>
        ) : (
          <>
            <p>
              Easing applies between motion keys. Choose a sibling path to
              replace the selected layer’s keys with a 2.5 second journey.
            </p>
            <select
              aria-label='Motion path'
              value={chosen?.id || ""}
              onChange={(ev) => P(ev.target.value)}
            >
              {paths.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
            <button
              disabled={!chosen}
              onClick={() => {
                const line = document.createElementNS(
                  "http://www.w3.org/2000/svg",
                  "path"
                );
                line.setAttribute("d", shape(chosen));
                const length = line.getTotalLength();
                if (!length) return e.notify("Choose a non-empty path");
                const { w, h, angle, opacity, r, fill } = n;
                set({
                  keys: Array.from({ length: 101 }, (_, i) => {
                    const p = line.getPointAtLength(
                      length * easing(i / 100, n.curve)
                    );
                    const pos = transform(chosen, {
                      x: (p.x * chosen.w) / (chosen.vw || chosen.w),
                      y: (p.y * chosen.h) / (chosen.vh || chosen.h),
                    });
                    return {
                      time: i * 25,
                      x: pos.x - w / 2,
                      y: pos.y - h / 2,
                      w,
                      h,
                      angle,
                      opacity,
                      r,
                      fill,
                    };
                  }),
                });
                e.open("Motion");
              }}
            >
              Bake path
            </button>
            <button onClick={() => e.open("Motion")}>Timeline</button>
          </>
        )}
      </>
    );
  }
  if (tab === "Motion nodes") {
    const graph = n.graph || [];
    return (
      <>
        <h3>Signal graph</h3>
        <p>
          Each row connects an input to a transform and an output. Rows combine
          in order. Scroll runs from 0 to 1 over the frame’s vertical scroll
          range. Set Overflow to vertical on the parent frame and extend its
          content below the edge.
        </p>
        <button
          aria-pressed={!!n.fixed}
          onClick={() => set({ fixed: !n.fixed })}
        >
          Pin while scrolling
        </button>
        {graph.map((node, i) => {
          const patch = (v: Partial<typeof node>) =>
            set({ graph: graph.map((t, j) => (j === i ? { ...t, ...v } : t)) });
          return (
            <section key={i}>
              <div className='row'>
                {pick("Source", signals, node.source, (source) =>
                  patch({ source })
                )}{" "}
                →{" "}
                {pick("Transform", operations, node.op, (op) => patch({ op }))}{" "}
                → {pick("Output", outputs, node.out, (out) => patch({ out }))}
              </div>
              <div className='row'>
                {node.source === "scroll" && (
                  <>
                    {slider(
                      "Start",
                      node.begin ?? 0,
                      (begin) => patch({ begin }),
                      0,
                      (node.end ?? 1) - 0.01,
                      0.01
                    )}
                    {slider(
                      "End",
                      node.end ?? 1,
                      (end) => patch({ end }),
                      (node.begin ?? 0) + 0.01,
                      1,
                      0.01
                    )}
                  </>
                )}
                {(["rate", "gain", "offset"] as const).map((k) => (
                  <label key={k}>
                    {k}
                    <input
                      type='number'
                      step='.1'
                      value={node[k]}
                      onChange={(ev) => patch({ [k]: +ev.target.value })}
                    />
                  </label>
                ))}
                <button
                  onClick={() =>
                    set({ graph: graph.filter((_, j) => i !== j) })
                  }
                >
                  Disconnect
                </button>
              </div>
            </section>
          );
        })}
        <button
          disabled={graph.length >= 12}
          onClick={() =>
            set({
              graph: [
                ...graph,
                {
                  source: "time",
                  op: "sine",
                  out: "y",
                  rate: 0.5,
                  gain: 80,
                  offset: 0,
                },
              ],
            })
          }
        >
          Connect nodes
        </button>
        <button
          disabled={graph.length >= 12}
          onClick={() =>
            set({
              graph: [
                ...graph,
                {
                  source: "scroll",
                  op: "linear",
                  out: "y",
                  rate: 1,
                  gain: 180,
                  offset: 0,
                },
              ],
            })
          }
        >
          Scroll parallax
        </button>
        {present}
      </>
    );
  }
  if (tab === "Particles") {
    const a = n.particles || {
      count: 60,
      speed: 1,
      size: 3,
      force: 0,
      trail: false,
    };
    return (
      <>
        <h3>Particle emitter</h3>
        <p>
          Uses this layer’s fill and bounds in presentation. Move the pointer to
          attract particles.
        </p>
        {slider(
          "Count",
          a.count,
          (count) => set({ particles: { ...a, count } }),
          1,
          200
        )}
        {slider(
          "Speed",
          a.speed,
          (speed) => set({ particles: { ...a, speed } }),
          0.1,
          5,
          0.1
        )}
        {slider(
          "Radius",
          a.size,
          (size) => set({ particles: { ...a, size } }),
          1,
          20
        )}
        {slider(
          "Attraction",
          a.force,
          (force) => set({ particles: { ...a, force } }),
          -1,
          1,
          0.05
        )}
        <button
          aria-pressed={a.trail}
          onClick={() => set({ particles: { ...a, trail: !a.trail } })}
        >
          Trails
        </button>
        <button onClick={() => set({ particles: n.particles ? undefined : a })}>
          {n.particles ? "Remove emitter" : "Add emitter"}
        </button>
        {present}
      </>
    );
  }
  const f = n.field || {
    type: "text" as const,
    variable: "answer",
    hint: "Enter a value",
    options: "Yes,No",
    required: false,
  };
  const rule = n.rule || {
    variable: "answer",
    equals: "Yes",
    otherwise: "",
    write: "",
    value: "",
  };
  return (
    <>
      <h3>Prototype controls</h3>
      <p>
        Use sample data only. Values stay in this preview. A text layer
        containing {"{{answer}}"} displays the current value.
      </p>
      <button onClick={() => set({ field: n.field ? undefined : f })}>
        {n.field ? "Remove input" : "Add input"}
      </button>
      {n.field && (
        <div className='row'>
          {pick(
            "Input type",
            ["text", "email", "select", "range", "checkbox"] as const,
            f.type,
            (type) => set({ field: { ...f, type } })
          )}
          {field("Variable", f.variable, (variable) =>
            set({ field: { ...f, variable } })
          )}
          {field("Placeholder", f.hint, (hint) =>
            set({ field: { ...f, hint } })
          )}
          {f.type === "select" &&
            field("Comma separated choices", f.options, (options) =>
              set({ field: { ...f, options } })
            )}
          <button
            aria-pressed={f.required}
            onClick={() => set({ field: { ...f, required: !f.required } })}
          >
            Required
          </button>
        </div>
      )}
      <h3>On activation</h3>
      <p>
        Set the success destination in Prototype. Leave the condition variable
        blank to always run. Writes happen on success.
      </p>
      <button onClick={() => set({ rule: n.rule ? undefined : rule })}>
        {n.rule ? "Remove condition" : "Add condition"}
      </button>
      {n.rule && (
        <div className='row'>
          {field("If variable", rule.variable, (variable) =>
            set({ rule: { ...rule, variable } })
          )}
          {field("Equals", rule.equals, (equals) =>
            set({ rule: { ...rule, equals } })
          )}
          <select
            aria-label='Otherwise'
            value={rule.otherwise}
            onChange={(ev) =>
              set({ rule: { ...rule, otherwise: ev.target.value } })
            }
          >
            <option value=''>Otherwise stay</option>
            {e.nodes
              .filter((v) => v.kind === "frame")
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
          </select>
          {field("Set variable", rule.write, (write) =>
            set({ rule: { ...rule, write } })
          )}
          {field("To value", rule.value, (value) =>
            set({ rule: { ...rule, value } })
          )}
        </div>
      )}
      {n.kind === "text" && (
        <>
          <h3>Public JSON data</h3>
          <p>
            Use an HTTPS endpoint that allows browser access. No credentials.
            The URL is visible to everyone with file access.
          </p>
          <div className='row'>
            <input
              placeholder='https://'
              value={url}
              onChange={(ev) => U(ev.target.value)}
            />
            {field("Property path", query, Q)}
            <button
              disabled={!/^https:\/\//.test(url)}
              onClick={() => set({ feed: { url, path: query } })}
            >
              Bind endpoint
            </button>
            {n.feed && (
              <button onClick={() => set({ feed: undefined })}>
                Remove binding
              </button>
            )}
          </div>
        </>
      )}
      {present}
    </>
  );
}
