import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { N, Doc, family, bounds, world, children } from "./model";
import { at } from "./animation";
import { Scene } from "./Scene";
export function download(file: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name.replace(/[/\\]/g, "-");
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export function render(nodes: N[], ids: string[], scale = 1) {
  const list = ids.length
    ? nodes.filter((v) => ids.includes(v.id))
    : nodes.filter((n) => n.parent === "root" && !n.hidden);
  if (!list.length) throw Error("Nothing to export");
  const b = bounds(list.map((n) => world(nodes, n)));
  const set = family(
    nodes,
    list.map((v) => v.id)
  );
  const group = new Set(set);
  for (const v of list) {
    let p = v.parent;
    while (p !== "root") {
      set.add(p);
      p = nodes.find((c) => c.id === p)?.parent || "root";
    }
  }
  const data = nodes
    .filter((v) => set.has(v.id))
    .map((n) =>
      group.has(n.id)
        ? n
        : {
            ...n,
            kind: "group" as const,
            alpha: 0,
            sw: 0,
            shadow: undefined,
            texture: undefined,
            glass: 0,
            fills: [],
          }
    );
  const w = Math.ceil(b.w * scale),
    h = Math.ceil(b.h * scale);
  const div = document.createElement("div"),
    root = createRoot(div);
  flushSync(() =>
    root.render(
      <svg width={w} height={h} viewBox={[b.x, b.y, b.w, b.h].join(" ")}>
        <Scene nodes={data} />
      </svg>
    )
  );
  div.querySelectorAll("foreignObject").forEach((el) => el.remove());
  const xml = new XMLSerializer().serializeToString(div.querySelector("svg")!);
  root.unmount();
  return { xml, w, h };
}
export async function raster(
  nodes: N[],
  ids: string[],
  scale: number,
  white = false
) {
  const { xml, w, h } = render(nodes, ids, scale);
  if (w * h > 32000000 || Math.max(w, h) > 16000)
    throw Error("Reduce resolution below 32 MP and 16,000 px");
  const img = new Image(),
    c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  if (white) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
  }
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  await img.decode();
  ctx.drawImage(img, 0, 0);
  return c;
}
export async function output(
  nodes: N[],
  ids: string[],
  format: string,
  scale: number
) {
  if (format === "svg")
    return new Blob([render(nodes, ids, scale).xml], { type: "image/svg+xml" });
  const c = await raster(
    nodes,
    ids,
    scale,
    format === "jpg" || format === "pdf"
  );
  if (format === "pdf") {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({
      unit: "px",
      format: [c.width, c.height],
      orientation: c.width > c.height ? "landscape" : "portrait",
      hotfixes: ["px_scaling"],
    });
    pdf.addImage(c, "PNG", 0, 0, c.width, c.height);
    return pdf.output("blob");
  }
  return new Promise<Blob>((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(Error("Encoder unavailable"))),
      "image/" + (format === "jpg" ? "jpeg" : format),
      0.96
    )
  );
}
export async function batch(
  nodes: N[],
  list: N[],
  format: string,
  scale: number
) {
  const Zip = (await import("jszip")).default,
    zip = new Zip();
  for (const [i, v] of list.entries())
    zip.file(
      i + 1 + "-" + v.name.replace(/[^\w -]/g, "") + "." + format,
      await output(nodes, [v.id], format, scale)
    );
  download(await zip.generateAsync({ type: "blob" }), "enigma.zip");
}
export function css(n: N, auto = false) {
  const px = (v: number) => Number(v.toFixed(2)) + "px";
  const props: Record<string, string> = {
    position: auto ? "relative" : "absolute",
    width: n.widthMode === "fill" ? "100%" : px(n.w),
    height: px(n.h),
    opacity: String(n.opacity),
    transform: "rotate(" + n.angle + "deg)",
    borderRadius: px(n.r),
  };
  if (!auto) Object.assign(props, { left: px(n.x), top: px(n.y) });
  if (n.layout && n.layout !== "free")
    Object.assign(props, {
      display: "flex",
      flexDirection: n.layout === "vertical" ? "column" : "row",
      gap: px(n.gap ?? 12),
      padding: n.pad?.map(px).join(" ") || "0",
      flexWrap: n.wrap ? "wrap" : "nowrap",
      alignItems: n.align || "start",
      justifyContent:
        n.justify === "between" ? "space-between" : n.justify || "start",
    });
  if (n.sw) props.border = px(n.sw) + " solid " + n.stroke;
  if (n.kind === "text")
    Object.assign(props, {
      color: n.fill,
      fontSize: px(n.fontSize || 24),
      fontFamily: n.font || "Arial",
      fontWeight: String(n.weight || 400),
      lineHeight: String(n.leading || 1.25),
    });
  else if (n.alpha) props.background = n.fill;
  if (n.shadows)
    props.boxShadow = n.shadows
      .map(
        (s) =>
          (s.inset ? "inset " : "") +
          [s.x, s.y, s.blur, s.spread].map(px).join(" ") +
          " " +
          s.color
      )
      .join(", ");
  return props;
}
export function source(d: Doc, id: string, fmt: string) {
  const ns = d.nodes,
    react = fmt === "React" || fmt === "TSX",
    tw = fmt === "Tailwind";
  const escape = (s: string) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const walk = (n: N, depth: number, auto = false): string => {
    const props = css(n, auto),
      decl = Object.entries(props).map(
        ([k, v]) =>
          k.replace(/[A-Z]/g, (s) => "-" + s.toLowerCase()) + ": " + v + ";"
      );
    if (fmt === "CSS") return decl.join("\n");
    const style = react
      ? "style={" + JSON.stringify(props) + "}"
      : tw
        ? 'class="' +
          decl
            .map(
              (s) =>
                "[" +
                s.slice(0, -1).replace(": ", ":").replaceAll(" ", "_") +
                "]"
            )
            .join(" ") +
          '"'
        : 'style="' + decl.join(" ") + '"';
    const kids = children(ns, n.id)
      .filter((c) => !c.hidden)
      .map((c) =>
        walk(c, depth + 1, !!n.layout && n.layout !== "free" && !c.absolute)
      );
    const body = n.src
      ? '<img src="' + n.src + '" alt="" width="100%" />'
      : react
        ? "{" + JSON.stringify(n.text || "") + "}"
        : escape(n.text || "");
    return (
      "  ".repeat(depth) +
      "<div " +
      style +
      ">" +
      body +
      (kids.length ? "\n" + kids.join("\n") + "\n" + "  ".repeat(depth) : "") +
      "</div>"
    );
  };
  const code = walk(ns.find((n) => n.id === id)!, 0);
  return react
    ? "export default function Design() {\n  return (\n" + code + "\n  )\n}"
    : code;
}

export async function recordMotion(nodes: N[], source: N, duration: number) {
  const mimeType = "video/webm";
  if (!window.MediaRecorder?.isTypeSupported(mimeType))
    throw Error("WebM recording is unavailable in this browser");
  const ids = family(nodes, [source.id]);
  const list = nodes.filter((n) => ids.has(n.id));
  const box = bounds([source, ...(source.keys || [])]);
  const scale = Math.min(1, 1920 / Math.max(box.w, box.h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.ceil((box.w * scale) / 2) * 2);
  canvas.height = Math.max(2, Math.ceil((box.h * scale) / 2) * 2);
  const ctx = canvas.getContext("2d")!;
  const stream = canvas.captureStream(24);
  try {
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size) chunks.push(ev.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });
    let failed = false;
    recorder.onerror = () => {
      failed = true;
    };
    const draw = async (time: number) => {
      const root = { ...at(source, time), parent: "root" };
      const data = list.map((n) => (n.id === root.id ? root : at(n, time)));
      const frame = await raster(data, [root.id], scale);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(frame, (root.x - box.x) * scale, (root.y - box.y) * scale);
    };
    await draw(0);
    recorder.start();
    try {
      const start = performance.now();
      let ms = 0;
      while (ms < duration && !failed) {
        await new Promise((r) => setTimeout(r, 1000 / 24));
        ms = Math.min(performance.now() - start, duration);
        await draw(ms);
      }
      await new Promise((r) => setTimeout(r, 1000 / 24));
    } finally {
      if (recorder.state !== "inactive") recorder.stop();
      await stopped;
    }
    if (failed || !chunks.length) throw Error("Video encoding failed");
    return new Blob(chunks, { type: mimeType });
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}
