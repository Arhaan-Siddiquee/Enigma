import { createContext, useContext, useRef, useState } from "react";
import type { N } from "./model";
import { evaluate, Inputs } from "./creative";
import { at } from "./animation";
import { useSignals } from "./signals";
import { auth } from "./Access";

export type Runtime = {
  input: Inputs;
  values: Map<string, string>;
  write: (k: string, v: string) => void;
  activate: (n: N) => void;
};
export const Run = createContext<Runtime | null>(null);
export function Interactive({ n }: { n: N }) {
  const run = useContext(Run);
  if (!run) return null;
  const f = n.field,
    p = n.particles;
  const key = f?.variable || n.id;
  const value = run.values.get(key) || "";
  const common = {
    "aria-label": f?.hint || key,
    required: f?.required,
    className: "liveInput",
    onChange: (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      run.write(
        key,
        ev.target.type === "checkbox"
          ? String((ev.target as HTMLInputElement).checked)
          : ev.target.value
      ),
  };
  return (
    <>
      {p && (
        <g pointerEvents='none' fill={n.fill}>
          {Array.from({ length: p.count }, (_, i) => {
            const t = (run.input.time * p.speed + i * 0.618) % 1,
              x = 0.5 + 0.46 * Math.sin(31 * i + t * 3),
              y = 1 - t;
            const a = x + (run.input["pointer X"] - x) * p.force,
              b = y + (run.input["pointer Y"] - y) * p.force;
            return (
              <g key={i} opacity={Math.sin(Math.PI * t)}>
                <circle cx={a * n.w} cy={b * n.h} r={p.size} />
                {p.trail && (
                  <line
                    x1={a * n.w}
                    y1={b * n.h}
                    x2={a * n.w - p.size * 4 * Math.cos(31 * i + t * 3)}
                    y2={b * n.h + p.size * 6}
                    stroke={n.fill}
                    strokeWidth={p.size}
                    opacity='.45'
                  />
                )}
              </g>
            );
          })}
        </g>
      )}
      {f && (
        <foreignObject
          width={n.w}
          height={n.h}
          onClick={(ev) => ev.stopPropagation()}
          onPointerDown={(ev) => ev.stopPropagation()}
        >
          {f.type === "select" ? (
            <select {...common} value={value}>
              <option value=''>{f.hint}</option>
              {f.options.split(",").map((o, i) => (
                <option key={i}>{o.trim()}</option>
              ))}
            </select>
          ) : f.type === "checkbox" ? (
            <input {...common} type='checkbox' checked={value === "true"} />
          ) : (
            <input
              {...common}
              type={f.type}
              placeholder={f.hint}
              value={f.type === "range" && !value ? "0" : value}
              autoComplete='off'
            />
          )}
        </foreignObject>
      )}
    </>
  );
}
export function useRuntime(nodes: N[]) {
  const [values, V] = useState(new Map<string, string>()),
    [api, A] = useState(new Map<string, string>()),
    [panel, P] = useState(false),
    [device, D] = useState("Canvas"),
    [vision, H] = useState("Normal"),
    [msg, M] = useState(""),
    [recording, R] = useState(false),
    [goal, G] = useState(""),
    [events, Log] = useState<{ layer: string; ms: number }[]>([]),
    [elapsed, T] = useState(0);
  const since = useRef(0);
  const { data } = auth.useSession();
  const sources = new Set(
    nodes.flatMap((v) => v.graph?.map((g) => g.source) || [])
  );
  const dynamic =
    sources.size > 0 || nodes.some((v) => v.particles || v.keys?.length);
  const [paused, pause] = useState(false);
  const signals = useSignals(dynamic && !paused);
  function write(k: string, v: string) {
    V((prev) => new Map(prev).set(k, v));
  }
  function log(layer: string) {
    if (recording)
      Log((prev) =>
        [
          ...prev,
          { layer, ms: Math.round(performance.now() - since.current) },
        ].slice(-1000)
      );
  }
  function finish(outcome: string) {
    log(outcome);
    T(Math.round(performance.now() - since.current));
    R(false);
    P(true);
  }
  async function load(n: N) {
    if (!n.feed) return;
    try {
      const url = new URL(n.feed.url);
      if (url.protocol !== "https:" || url.username || url.password)
        throw Error("Use a public HTTPS endpoint");
      if (
        !confirm(
          "Fetch public data from " +
            url.href +
            "? This site will receive your network request."
        )
      )
        return;
      const res = await fetch(url, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok || !res.body) throw Error("HTTP " + res.status);
      const reader = res.body.getReader(),
        decoder = new TextDecoder();
      let raw = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        raw += decoder.decode(value, { stream: true });
        if (raw.length > 500000) {
          await reader.cancel();
          throw Error("Response too large");
        }
      }
      let v = JSON.parse(raw + decoder.decode());
      for (const part of n.feed.path.split(".").filter(Boolean))
        v = v != null && Object.hasOwn(v, part) ? v[part] : null;
      if (!["string", "number", "boolean"].includes(typeof v))
        throw Error("Choose a property with a simple value");
      A((prev) => new Map(prev).set(n.id, String(v).slice(0, 2000)));
      M("Updated " + n.name);
    } catch (err) {
      M(String(err));
    }
  }
  function render(n: N) {
    const last = n.keys?.at(-1)?.time;
    const animated = last ? at(n, (signals.sample.time * 1000) % last) : n;
    const out = evaluate(animated, signals.sample);
    if (n.kind !== "text") return out;
    return {
      ...out,
      text:
        api.get(n.id) ??
        n.text?.replace(/\{\{([^{}]+)\}\}/g, (_, key) => values.get(key) ?? ""),
    };
  }
  const devices: Record<string, number[]> = {
    Phone: [390, 844],
    Tablet: [768, 1024],
    Desktop: [1440, 900],
  };
  const filters: Record<string, string> = {
    Normal: "none",
    "Low vision": "blur(2.4px)",
    Monochrome: "grayscale(1)",
    Deuteranopia: "url(#deutan)",
    Protanopia: "url(#protan)",
  };
  const menu = (
    <>
      {dynamic && (
        <button onClick={() => pause(!paused)}>
          {paused ? "Resume animation" : "Pause animation"}
        </button>
      )}
      <button onClick={() => P(!panel)}>Simulation</button>
      {recording && (
        <button onClick={() => finish("Completed")}>● Finish task</button>
      )}
      {signals.mode && (
        <button onClick={signals.stop}>Stop {signals.mode}</button>
      )}
    </>
  );
  const controls = (
    <>
      <svg width='0' height='0' style={{ position: "absolute" }}>
        <defs>
          <filter id='deutan' colorInterpolationFilters='linearRGB'>
            <feColorMatrix values='.367 .861 -.228 0 0 .28 .673 .047 0 0 -.012 .043 .969 0 0 0 0 0 1 0' />
          </filter>
          <filter id='protan' colorInterpolationFilters='linearRGB'>
            <feColorMatrix values='.152 1.053 -.205 0 0 .115 .786 .099 0 0 -.004 -.048 1.052 0 0 0 0 0 1 0' />
          </filter>
        </defs>
      </svg>
      {panel && (
        <section className='session'>
          <div className='spread'>
            <strong>Preview settings</strong>
            <button onClick={() => P(false)}>Done</button>
          </div>
          <label>
            Device
            <select
              aria-label='Device'
              value={device}
              onChange={(ev) => D(ev.target.value)}
            >
              {["Canvas", ...Object.keys(devices)].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Vision
            <select
              aria-label='Vision'
              value={vision}
              onChange={(ev) => H(ev.target.value)}
            >
              {Object.keys(filters).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <p>
            Approximate vision filters. Use Tab and Enter to test navigation.
            Use sample data only.
          </p>
          {sources.has("sound") && (
            <>
              <button onClick={() => signals.start("mic")}>
                Enable microphone
              </button>
              <label>
                Local audio
                <input
                  type='file'
                  accept='audio/*'
                  onChange={(ev) => {
                    const f = ev.target.files?.[0];
                    if (f) signals.start("file", f);
                  }}
                />
              </label>
            </>
          )}
          {["hand X", "hand Y", "pinch"].some((k) =>
            sources.has(k as keyof Inputs)
          ) &&
            (data?.user.emailVerified ? (
              <button onClick={() => signals.start("hands")}>
                Enable hand camera · 1 action
              </button>
            ) : (
              <p>Sign in to enable hand tracking.</p>
            ))}
          <p>{signals.status}</p>
          {nodes
            .filter((n) => n.feed)
            .map((n) => (
              <button key={n.id} onClick={() => load(n)}>
                Fetch {n.name} · {new URL(n.feed!.url).hostname}
              </button>
            ))}
          <p>{msg}</p>
          <h4>Usability test</h4>
          <p>
            With participant consent, record layer IDs and times in this tab
            only. No field contents or media. Exit clears the session.
          </p>
          {!recording ? (
            <>
              <input
                aria-label='Task'
                placeholder='Task to complete'
                value={goal}
                onChange={(ev) => G(ev.target.value)}
              />
              <button
                disabled={!goal.trim()}
                onClick={() => {
                  if (
                    !confirm(
                      "I consent to logging interactions and timing for this task on this device."
                    )
                  )
                    return;
                  Log([]);
                  T(0);
                  since.current = performance.now();
                  R(true);
                  P(false);
                }}
              >
                Start task
              </button>
            </>
          ) : (
            <button onClick={() => finish("Abandoned")}>Abandon task</button>
          )}
          {!!elapsed && (
            <>
              <p>
                {events.at(-1)?.layer} · {elapsed} ms ·{" "}
                {Math.max(0, events.length - 1)} interactions
              </p>
              <button
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(
                    new Blob(
                      [JSON.stringify({ goal, elapsed, events }, null, 2)],
                      { type: "application/json" }
                    )
                  );
                  a.download = "task.json";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                }}
              >
                Export session JSON
              </button>
              <button
                onClick={() => {
                  Log([]);
                  T(0);
                }}
              >
                Discard
              </button>
            </>
          )}
        </section>
      )}
    </>
  );
  return {
    values,
    write,
    render,
    menu,
    controls,
    input: signals.input,
    sample: signals.sample,
    log,
    device: devices[device],
    filter: filters[vision],
    reset: () => {
      V(new Map());
      A(new Map());
      signals.input.current.scroll = 0;
    },
  };
}
