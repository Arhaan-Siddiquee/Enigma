import { make, N, parse, blank } from "./model";
import { Editor } from "./useEditor";
export function choose(
  accept: string,
  fn: (file: File) => Promise<void>,
  notify: (s: string) => void
) {
  const el = document.createElement("input");
  el.type = "file";
  el.accept = accept;
  el.onchange = () => {
    const f = el.files?.[0];
    if (f) fn(f).catch((err) => notify(err.message.slice(0, 120)));
  };
  el.click();
}
export async function load(e: Editor, file: File, replace = false) {
  if (file.size > 16e6) throw Error("File exceeds 16 MB");
  if (/\.(json|enigma)$/i.test(file.name)) {
    const d = parse(JSON.parse(await file.text()));
    if (confirm("Import as a new local document?"))
      await (await import("./storage")).newLocal(d);
    return;
  }
  if (file.type === "image/svg+xml") {
    const doc = new DOMParser().parseFromString(
      await file.text(),
      "image/svg+xml"
    );
    const paths = Array.from(doc.querySelectorAll("path")).slice(0, 500),
      vb = doc.documentElement
        .getAttribute("viewBox")
        ?.split(/[ ,]+/)
        .map(Number);
    const list = paths.map((el) =>
      make("path", e.page.id, e.center.x - 80, e.center.y - 80, {
        d: el.getAttribute("d") || "",
        vw: vb?.[2] || 100,
        vh: vb?.[3] || 100,
        w: 160,
        h: 160,
        sw: 0,
        alpha: 1,
        fill: /^#[\da-f]{6}$/i.test(el.getAttribute("fill") || "")
          ? el.getAttribute("fill")!
          : "#9285ff",
      })
    );
    if (!list.length) throw Error("Only plain SVG paths are supported");
    parse({ ...blank(), pages: [e.page], nodes: list });
    e.add(list);
    return;
  }
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw Error("Choose PNG, JPEG or WebP");
  const img = await createImageBitmap(file);
  if (img.width * img.height > 32000000) throw Error("Image exceeds 32 MP");
  const c = document.createElement("canvas"),
    s = Math.min(1, (e.shared ? 480 : 1800) / Math.max(img.width, img.height));
  c.width = Math.max(1, img.width * s);
  c.height = Math.max(1, img.height * s);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const src = c.toDataURL("image/webp", 0.88);
  if (replace) e.change({ src, original: undefined });
  else
    e.create("image", {
      src,
      name: file.name.slice(0, 120),
      w: c.width,
      h: c.height,
    });
}
export async function customFont(file: File, e: Editor) {
  if (!/\.(ttf|woff2?|otf)$/i.test(file.name) || file.size > 8e6)
    throw Error("Invalid font or over 8 MB");
  const name = file.name
    .split(".")[0]
    .replace(/[^a-z0-9 -]/gi, "")
    .slice(0, 60);
  const font = new FontFace(name, await file.arrayBuffer());
  document.fonts.add(await font.load());
  e.change({ font: name });
  e.notify("Loaded for this session only");
}
export const fonts = [
  "Arial",
  "Georgia",
  "Times New Roman",
  "Courier New",
  "Verdana",
  "Inter",
  "Manrope",
  "Roboto",
  "Space Grotesk",
  "Lora",
  "DM Sans",
  "Playfair Display",
  "Poppins",
  "Montserrat",
  "Oswald",
  "Bebas Neue",
  "Inconsolata",
  "Fira Code",
  "Outfit",
  "Work Sans",
];
export function google(font: string) {
  if (fonts.indexOf(font) < 5 || document.getElementById("font-" + font))
    return;
  const link = document.createElement("link");
  link.id = "font-" + font;
  link.rel = "stylesheet";
  link.href =
    "https://fonts.googleapis.com/css2?family=" +
    encodeURIComponent(font) +
    "&display=swap";
  document.head.append(link);
}
export async function background(
  n: N,
  progress: (s: string) => void,
  signal: AbortSignal
) {
  progress("Loading MediaPipe…");
  const { FilesetResolver, ImageSegmenter } = await import(
    "@mediapipe/tasks-vision"
  );
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm"
  );
  signal.throwIfAborted();
  progress("Loading portrait model…");
  const model = await ImageSegmenter.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",
    },
    outputConfidenceMasks: true,
  });
  try {
    const img = new Image();
    img.src = n.src!;
    await img.decode();
    signal.throwIfAborted();
    progress("Segmenting portrait…");
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, img.width, img.height),
      result = model.segment(img),
      mask = result.confidenceMasks![0],
      values = mask.getAsFloat32Array();
    for (let i = 0; i < img.width * img.height; i++)
      pixels.data[4 * i + 3] *=
        values[
          Math.floor((Math.floor(i / img.width) * mask.height) / img.height) *
            mask.width +
            Math.floor(((i % img.width) * mask.width) / img.width)
        ];
    result.close();
    ctx.putImageData(pixels, 0, 0);
    return c.toDataURL("image/webp", 0.94);
  } finally {
    model.close();
  }
}
export async function trace(
  n: N,
  detail: number,
  levels: number,
  threshold: number
) {
  const img = new Image();
  img.src = n.src!;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = detail;
  c.height = Math.max(1, Math.min(200, (detail * n.h) / n.w));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const worker = new Worker(new URL("./trace.worker.ts", import.meta.url));
  try {
    const groups = await new Promise<Record<string, string>>(
      (resolve, reject) => {
        worker.onmessage = (ev) => resolve(ev.data);
        worker.onerror = () => reject(Error("Trace worker failed"));
        worker.postMessage({
          pixels: ctx.getImageData(0, 0, c.width, c.height),
          levels,
          threshold,
        });
      }
    );
    return Object.entries(groups).map(([fill, d]) =>
      make("path", n.page, n.x + n.w + 20, n.y, {
        parent: n.parent,
        name: "Trace " + fill,
        d,
        fill,
        vw: c.width,
        vh: c.height,
        w: n.w,
        h: n.h,
        alpha: 1,
        sw: 0,
      })
    );
  } finally {
    worker.terminate();
  }
}
export async function reconstruct(n: N, progress: (s: string) => void) {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    logger: (m) =>
      progress(m.status + " " + Math.round(m.progress * 100) + "%"),
  });
  try {
    const img = new Image();
    img.src = n.src!;
    await img.decode();
    const result = await worker.recognize(img, {}, { blocks: true });
    const sx = n.w / img.width,
      sy = n.h / img.height;
    const frame = make("frame", n.page, n.x + n.w + 20, n.y, {
      name: "Screenshot reconstruction",
      w: n.w,
      h: n.h,
      parent: n.parent,
    });
    const canvas = document.createElement("canvas");
    const w = (canvas.width = 240),
      h = (canvas.height = Math.min(
        500,
        Math.max(1, Math.round((w * n.h) / n.w))
      ));
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    function color(i: number) {
      return (
        "#" +
        [0, 1, 2]
          .map((k) => data[4 * i + k].toString(16).padStart(2, "0"))
          .join("")
      );
    }
    frame.fill = color(0);
    // Flood-fill flat regions. Ignore small glyphs, noise and irregular photographs.
    const seen = new Uint8Array(w * h),
      shapes: N[] = [];
    for (let i = 0; i < w * h && shapes.length < 180; i++) {
      if (seen[i]) continue;
      const queue = [i];
      seen[i] = 1;
      let x0 = w,
        x1 = 0,
        y0 = h,
        y1 = 0;
      for (let j = 0; j < queue.length; j++) {
        const v = queue[j],
          x = v % w,
          y = Math.floor(v / w);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        for (const k of [
          v - w,
          v + w,
          x ? v - 1 : -1,
          x < w - 1 ? v + 1 : -1,
        ]) {
          if (
            k < 0 ||
            k >= w * h ||
            seen[k] ||
            [0, 1, 2].some(
              (c) => Math.abs(data[4 * k + c] - data[4 * i + c]) > 16
            )
          )
            continue;
          queue.push(k);
          seen[k] = 1;
        }
      }
      const width = x1 - x0 + 1,
        height = y1 - y0 + 1,
        ratio = queue.length / (width * height);
      if (
        width < 6 ||
        height < 4 ||
        queue.length < 60 ||
        ratio < 0.67 ||
        width * height > w * h * 0.96
      )
        continue;
      shapes.push(
        make(
          ratio < 0.83 && Math.abs(width - height) < 3 ? "ellipse" : "rect",
          n.page,
          (x0 * n.w) / w,
          (y0 * n.h) / h,
          {
            parent: frame.id,
            name: "Region " + (shapes.length + 1),
            w: (width * n.w) / w,
            h: (height * n.h) / h,
            fill: color(i),
          }
        )
      );
    }
    shapes.sort((a, b) => b.w * b.h - a.w * a.h);
    const text = (result.data.blocks || []).flatMap((b) =>
      b.paragraphs.flatMap((p) =>
        p.lines.map((l) => {
          const { x0, y0, x1, y1 } = l.bbox;
          const x = x0 * sx,
            y = y0 * sy;
          const bg =
            [...shapes]
              .reverse()
              .find(
                (v) => x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h
              )?.fill || frame.fill;
          return make("text", n.page, x, y, {
            parent: frame.id,
            fill: parseInt(bg.slice(3, 5), 16) < 120 ? "#ffffff" : "#121212",
            name: "OCR " + Math.round(l.confidence) + "%",
            text: l.text.trim(),
            w: (x1 - x0) * sx,
            h: (y1 - y0) * sy,
            fontSize: Math.max(1, (y1 - y0) * sy * 0.85),
          });
        })
      )
    );
    return [frame, ...shapes, ...text];
  } finally {
    await worker.terminate();
  }
}
