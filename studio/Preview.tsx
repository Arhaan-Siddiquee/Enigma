import { Run, useRuntime } from "./Runtime";
import React, { useState, useRef, useEffect } from "react";
import { N, family, bounds, children } from "./model";
import { layout } from "./layout";
import { Editor } from "./useEditor";
import { Scene } from "./Scene";
import { Num } from "./Controls";
import { spring, at, interpolate } from "./animation";
import { recordMotion, download } from "./output";
function normalized(ns: N[], v: N) {
  return ns.map((n) =>
    n.id === v.id ? { ...n, x: 0, y: 0, angle: 0, parent: "root" } : n
  );
}
export function Present({ e }: { e: Editor }) {
  const rt = useRuntime(e.nodes);
  const [position, move] = useState({ x: 0, y: 0 });
  const frames = e.nodes.filter((v) => v.kind === "frame");
  const start =
    frames.find(
      (v) => v.id === new URLSearchParams(location.search).get("play")
    ) ||
    frames.find((v) => v.start) ||
    frames.find((v) => v.id === e.n?.id) ||
    frames[0] ||
    e.n ||
    e.nodes[0];
  const [stack, nav] = useState<N[]>(start ? [start] : []),
    [overlay, popup] = useState<N>(),
    [t, time] = useState(1),
    [action, set] = useState<N>(),
    [previous, from] = useState<N>(),
    raf = useRef(0);
  const current = stack[stack.length - 1],
    view = overlay || current;
  useEffect(() => {
    move({ x: 0, y: 0 });
    rt.input.current.scroll = 0;
  }, [view?.id, rt.input]);
  function activate(v: N) {
    if (v.rule) {
      const rule = v.rule;
      if (
        rule.variable &&
        (rt.values.get(rule.variable) ?? "") !== rule.equals
      ) {
        if (!rule.otherwise) return;
        v = { ...v, action: "go", target: rule.otherwise };
      } else {
        for (const field of Array.from(
          document.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
            ".show .liveInput"
          )
        ))
          if (!field.reportValidity()) return;
        if (rule.write) rt.write(rule.write, rule.value);
      }
    }

    if (v.action === "link" && v.url) {
      if (confirm("Open " + v.url + "?"))
        window.open(v.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (v.action === "back") {
      if (overlay) popup(undefined);
      else if (stack.length > 1) nav(stack.slice(0, -1));
      return;
    }
    if (v.action === "close") return popup(undefined);
    const dest = frames.find((n) => n.id === v.target);
    if (!dest) return;
    from(current);
    set(v);
    if (v.action === "overlay") popup(dest);
    else {
      popup(undefined);
      nav([...stack, dest]);
    }
    cancelAnimationFrame(raf.current);
    time(1);
    if (
      !v.transition ||
      v.transition === "instant" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const begin = performance.now();
    time(0);
    const tick = (now: number) => {
      const p = Math.min(1, (now - begin) / Math.max(1, v.duration || 300));
      time(
        p === 1
          ? 1
          : v.transition === "spring"
            ? spring(p * 0.7)
            : v.ease === "linear"
              ? p
              : v.ease === "ease-in"
                ? p * p
                : v.ease === "ease-out"
                  ? 1 - (1 - p) ** 2
                  : p * p * (3 - 2 * p)
      );
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }
  const run = useRef(activate);
  run.current = activate;
  useEffect(() => {
    if (!view) return;
    const set = family(e.nodes, [view.id]),
      list = e.nodes.filter((v) => set.has(v.id));
    const listener = (ev: KeyboardEvent) => {
      if ((ev.target as Element)?.closest?.("input,select,textarea,button"))
        return;
      const v = list.find(
        (c) => c.trigger === "key" && (c.key || "Enter") === ev.key
      );
      if (v) run.current(v);
    };
    const timers = list
      .filter((v) => v.trigger === "delay")
      .map((v) =>
        setTimeout(() => run.current(v), Math.max(100, v.delay || 500))
      );
    window.addEventListener("keydown", listener);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", listener);
    };
  }, [view, e.nodes]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const press = useRef([0, 0]);
  const [states, updateStates] = useState<Record<string, string>>({});
  function stateOf(c: N) {
    if (!c.instance || !c.componentSet || !states[c.id]) return c;
    const variant = e.doc.nodes.find(
      (a) =>
        a.main &&
        a.componentSet === c.componentSet &&
        a.variant?.toLowerCase() === states[c.id]
    );
    if (!variant) return c;
    const next = { ...c };
    for (const key of [
      "fill",
      "alpha",
      "stroke",
      "sw",
      "r",
      "opacity",
      "shadows",
      "fills",
      "text",
    ] as const)
      if (!c.overrides?.includes(key))
        Object.assign(next, { [key]: variant[key] });
    return next;
  }
  const [width, height] = rt.device ?? [];
  const screens = React.useMemo(() => {
    const result = new Map<string, N[]>();
    if (width && height) {
      for (const screen of [current, overlay]) {
        if (!screen) continue;
        const d = structuredClone(e.doc);
        const frame = d.nodes.find((n) => n.id === screen.id);
        if (!frame) continue;
        frame.w = width;
        frame.h = height;
        result.set(screen.id, layout(d, e.doc).nodes);
      }
    }
    return result;
  }, [e.doc, width, height, current, overlay]);
  function display(v: N) {
    const [dw, dh] = rt.device || [v.w, v.h];
    const scale = Math.min(
        (innerWidth - 48) / dw,
        (innerHeight - 135) / dh,
        1.5
      ),
      scroll = v.scroll || "none",
      size = bounds(children(e.nodes, v.id));
    const w =
        scroll === "horizontal" || scroll === "both"
          ? Math.max(v.w, size.x + size.w)
          : v.w,
      h =
        scroll === "vertical" || scroll === "both"
          ? Math.max(v.h, size.y + size.h)
          : v.h;
    const old = previous ? family(e.nodes, [previous.id]) : new Set();
    const source = screens.get(v.id) ?? e.nodes;
    const data = normalized(source, v)
      .map(rt.render)
      .map(stateOf)
      .map((c) => {
        if (c.id === v.id) return { ...c, clip: false };
        if (c.fixed) return { ...c, x: c.x + position.x, y: c.y + position.y };
        if (action?.transition === "smart" && t < 1) {
          const src = e.nodes.find(
            (a) => old.has(a.id) && a.name === c.name && a.kind === c.kind
          );
          if (src) return interpolate(src, c, t);
        }
        return c;
      });
    const fire = (ev: React.MouseEvent, type: string) => {
      let target = (ev.target as Element).closest("[data-node]");
      while (target) {
        const c = e.by.get(target.getAttribute("data-node")!);
        if (c?.instance && c.componentSet) {
          if (c.variant?.toLowerCase() === "disabled") return;
          if (["press", "release", "enter", "leave"].includes(type))
            updateStates((old) => ({
              ...old,
              [c.id]:
                type === "leave" ? "" : type === "press" ? "active" : "hover",
            }));
        }
        if (
          c &&
          (c.trigger || "click") === type &&
          (c.target || c.action || c.rule)
        ) {
          ev.stopPropagation();
          activate(c);
          break;
        }
        target = target.parentElement?.closest("[data-node]") || null;
      }
    };
    return (
      <div
        key={v.id}
        style={{
          filter: rt.filter,
          borderRadius: rt.device ? (dw < 500 ? 32 : 14) : 0,
          boxShadow: rt.device
            ? "0 0 0 8px #292827,0 0 0 10px #787675,0 18px 64px black"
            : undefined,
          width: dw * scale,
          height: dh * scale,
          overflow: scroll === "none" ? "hidden" : "auto",
          opacity: action?.transition === "fade" ? t : 1,
          transform:
            action?.transition === "slide"
              ? "translateX(" + (1 - t) * 100 + "%)"
              : action?.transition === "spring"
                ? "scale(" + (0.8 + 0.2 * t) + ")"
                : undefined,
        }}
        onScroll={(ev) => {
          const el = ev.currentTarget;
          move({ x: el.scrollLeft / scale, y: el.scrollTop / scale });
          rt.input.current.scroll =
            el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
        }}
        onPointerMove={(ev) => {
          const r = ev.currentTarget.getBoundingClientRect();
          rt.input.current["pointer X"] = (ev.clientX - r.left) / r.width;
          rt.input.current["pointer Y"] = (ev.clientY - r.top) / r.height;
        }}
        onClick={(ev) => {
          if (!(ev.target as Element).closest(".liveInput"))
            rt.log(
              (ev.target as Element)
                .closest("[data-node]")
                ?.getAttribute("data-node") || "canvas"
            );

          ev.stopPropagation();
          fire(ev, "click");
        }}
        onMouseOver={(ev) => fire(ev, "enter")}
        onMouseOut={(ev) => fire(ev, "leave")}
        onPointerDown={(ev) => {
          press.current = [ev.clientX, ev.clientY];
          fire(ev, "press");
        }}
        onPointerUp={(ev) => {
          fire(ev, "release");
          if (
            Math.hypot(
              ev.clientX - press.current[0],
              ev.clientY - press.current[1]
            ) > 15
          )
            fire(ev, "drag");
        }}
      >
        <svg
          style={{ maxWidth: "none" }}
          width={
            (rt.device ? Math.max(dw, scroll === "none" ? dw : w) : w) * scale
          }
          height={
            (rt.device ? Math.max(dh, scroll === "none" ? dh : h) : h) * scale
          }
          viewBox={
            "0 0 " +
            (rt.device ? Math.max(dw, scroll === "none" ? dw : w) : w) +
            " " +
            (rt.device ? Math.max(dh, scroll === "none" ? dh : h) : h)
          }
        >
          <Run.Provider
            value={{
              input: rt.sample,
              values: rt.values,
              write: rt.write,
              activate,
            }}
          >
            <Scene nodes={data} root={v.id} />
          </Run.Provider>
        </svg>
      </div>
    );
  }
  return (
    <div className='show'>
      <nav>
        <button
          onClick={() => nav(stack.length > 1 ? stack.slice(0, -1) : stack)}
        >
          Back
        </button>
        <button
          onClick={() => {
            rt.reset();
            nav(start ? [start] : []);
            popup(undefined);
          }}
        >
          Restart
        </button>
        <button
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen()
          }
        >
          Fullscreen
        </button>
        {rt.menu}
        <button onClick={() => e.open("")}>Exit</button>
      </nav>
      {current ? display(current) : <p>Create a frame to present a flow.</p>}
      {rt.controls}
      {overlay && (
        <div className='veil' onClick={() => popup(undefined)}>
          {display(overlay)}
        </div>
      )}
    </div>
  );
}
export function Preview({ e }: { e: Editor }) {
  const n = e.n || e.nodes[0],
    [widths, W] = useState([375, 768, 1280]),
    [rx, X] = useState(12),
    [ry, Y] = useState(-22),
    [rz, Z] = useState(4),
    [focal, F] = useState(900),
    [duration, D] = useState(2500),
    [time, T] = useState(0),
    [play, P] = useState(false),
    [recording, setRecording] = useState(false),
    [loop, L] = useState(true),
    [mass, M] = useState(1),
    [stiffness, S] = useState(140),
    [damping, A] = useState(15),
    [velocity, V] = useState(0),
    [physics, H] = useState(false);
  const source =
    e.nodes.find(
      (v) => v.kind === "frame" && family(e.nodes, [v.id]).has(n.id)
    ) || n;
  useEffect(() => {
    if (!play) return;
    let start = 0,
      raf = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const elapsed = now - start;
      if (elapsed >= duration && !loop) {
        P(false);
        T(duration);
        return;
      }
      T(elapsed % duration);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play, duration, loop]);
  const scene = (v: N, ns: N[], width: number) => (
    <svg
      width={width}
      height={(width * v.h) / v.w}
      viewBox={"0 0 " + v.w + " " + v.h}
    >
      <Scene nodes={normalized(ns, v)} root={v.id} />
    </svg>
  );
  if (e.panel === "Responsive")
    return (
      <div className='preview'>
        {widths.map((width, i) => {
          const d = structuredClone(e.doc),
            v = d.nodes.find((a) => a.id === source.id)!;
          v.w = width;
          v.widthMode = "fixed";
          layout(d, e.doc);
          const overflow = children(d.nodes, v.id).filter(
            (c) => c.x + c.w > width || c.y + c.h > v.h || c.x < 0 || c.y < 0
          );
          return (
            <div key={i} style={{ flexShrink: 0, width: Math.min(width, 320) }}>
              <Num
                label='Width'
                value={width}
                set={(val) => W(widths.map((w, j) => (i === j ? val : w)))}
                min={100}
                max={3000}
              />
              <p>
                {overflow.length
                  ? "Overflow · " + overflow.map((a) => a.name).join(", ")
                  : "Inside frame"}
              </p>
              {scene(v, d.nodes, Math.min(width, 320))}
            </div>
          );
        })}
      </div>
    );
  if (e.panel === "Perspective")
    return (
      <>
        <div className='grid2'>
          {[rx, ry, rz, focal].map((v, i) => (
            <Num
              key={i}
              value={v}
              label={["X°", "Y°", "Z°", "Perspective"][i]}
              set={[X, Y, Z, F][i]}
              min={i === 3 ? 200 : -180}
              max={i === 3 ? 4000 : 180}
            />
          ))}
        </div>
        <div
          className='preview'
          style={{ justifyContent: "center", padding: 65 }}
        >
          <div
            style={{
              transform:
                "perspective(" +
                focal +
                "px) rotateX(" +
                rx +
                "deg) rotateY(" +
                ry +
                "deg) rotateZ(" +
                rz +
                "deg)",
              boxShadow: "0 25px 40px #0009",
              outline: "5px solid #383841",
              borderRadius: 12,
              overflow: "hidden",
            }}
          >
            {scene(n, e.nodes, Math.min(500, (320 * n.w) / n.h))}
          </div>
        </div>
      </>
    );
  const data = e.nodes.map((v) => at(v, time)),
    key = {
      time,
      x: n.x,
      y: n.y,
      w: n.w,
      h: n.h,
      fill: n.fill,
      r: n.r,
      angle: n.angle,
      opacity: n.opacity,
    };
  const save = (keys: N["keys"]) =>
    e.change({ keys: keys?.sort((a, b) => a.time - b.time) }, [n.id]);
  return (
    <>
      <div className='row'>
        <button onClick={() => P(!play)}>{play ? "Pause" : "Play"}</button>
        <button className={loop ? "active" : ""} onClick={() => L(!loop)}>
          Loop
        </button>
        <button
          onClick={() =>
            save([...(n.keys || []).filter((v) => v.time !== time), key])
          }
        >
          Add keyframe
        </button>
        <button
          disabled={recording}
          onClick={async () => {
            setRecording(true);
            try {
              download(
                await recordMotion(e.nodes, source, duration),
                source.name + ".webm"
              );
            } catch (err) {
              e.notify(String(err));
            } finally {
              setRecording(false);
            }
          }}
        >
          {recording ? "Recording…" : "Export WebM"}
        </button>
        <button onClick={() => H(!physics)}>Spring preview</button>
      </div>
      <div className='grid2'>
        <Num label='Time ms' value={time} min={0} max={duration} set={T} />
        <Num
          label='Duration ms'
          value={duration}
          min={100}
          max={60000}
          set={D}
        />
      </div>
      <input
        type='range'
        min={0}
        max={duration}
        value={time}
        onChange={(ev) => T(+ev.target.value)}
      />
      {physics && (
        <div className='grid2'>
          {[mass, stiffness, damping, velocity].map((v, i) => (
            <Num
              key={i}
              label={["Mass", "Stiffness", "Damping", "Velocity"][i]}
              value={v}
              min={i === 3 ? -100 : 0.1}
              max={500}
              set={[M, S, A, V][i]}
            />
          ))}
        </div>
      )}
      <div className='preview'>
        <div
          style={{
            transform: physics
              ? "translateX(" +
                200 * spring(time / 1000, mass, stiffness, damping, velocity) +
                "px)"
              : undefined,
          }}
        >
          {scene(source, data, Math.min(480, (320 * source.w) / source.h))}
        </div>
      </div>
      {n.keys?.map((v, i) => (
        <div className='row' key={i}>
          <button onClick={() => T(v.time)}>
            {n.name} · {Math.round(v.time)} ms
          </button>
          <button
            onClick={() =>
              save(n.keys!.map((k) => (k === v ? { ...k, time } : k)))
            }
          >
            Move here
          </button>
          <button onClick={() => save(n.keys!.filter((k) => k !== v))}>
            Delete
          </button>
        </div>
      ))}
      <p>
        Move the playhead and capture the selected layer. Close this panel to
        edit the layer before adding another keyframe.
      </p>
    </>
  );
}
