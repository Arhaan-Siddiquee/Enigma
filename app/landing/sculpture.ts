const { sin, cos, PI, hypot } = Math;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (v: number) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};

// Cross sections of three continuous space curves. Interpolate corresponding
// samples before projection so the same ribs travel between forms.
function curve(t: number) {
  const r = 1.08 + 0.42 * cos(3 * t),
    flower = 1 + 0.47 * cos(5 * t);
  return [
    [r * cos(2 * t), r * sin(2 * t), 0.74 * sin(3 * t)],
    [1.06 * cos(3 * t), 1.39 * sin(t), 0.82 * sin(3 * t)],
    [flower * cos(t), flower * sin(t), 0.5 * sin(5 * t)],
  ];
}
export function animate(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  select: (i: number) => void
) {
  const ctx = canvas.getContext("2d")!;
  const pin = root.firstElementChild as HTMLElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let angle = 0,
    target = 0,
    tilt = 0,
    up = 0,
    last = 0,
    clock = 0,
    step = -1,
    frame = 0,
    progress = 0,
    visible = false;
  let drag: number | null = null;
  const count = 164;
  const samples = Array.from({ length: count }, (_, i) =>
    curve((i * 2 * PI) / count)
  );
  function render() {
    const size = canvas.width;
    ctx.setTransform(size / 4.98, 0, 0, size / 4.98, size / 2, size / 2);
    ctx.clearRect(-2.5, -2.5, 5, 5);
    const phase = reduced.matches ? Math.round(progress) : progress;
    const k = phase >= 1 ? 1 : 0,
      f = smooth(phase - k);
    const a = angle + 0.26 * sin(clock * 0.75) + phase * PI,
      b = tilt + 0.23 * cos(clock * 0.53) + 0.18;
    const spin = clock * 0.115 + phase * 2.65 - 0.47;
    const points = samples.map(([one, two, three], i) => {
      const from = k ? two : one,
        to = k ? three : two;
      const x = from[0] * (1 - f) + to[0] * f,
        y = from[1] * (1 - f) + to[1] * f,
        z = from[2] * (1 - f) + to[2] * f;
      const u = x * cos(a) + z * sin(a),
        w = z * cos(a) - x * sin(a);
      const v = y * cos(b) - w * sin(b),
        depth = y * sin(b) + w * cos(b);
      const scale = 6 / (6 - depth);
      return {
        x: (u * cos(spin) - v * sin(spin)) * scale,
        y: (v * cos(spin) + u * sin(spin)) * scale,
        depth,
        i,
        r: scale * (0.374 + 0.048 * sin((i * PI * 8) / count + clock * 1.2)),
      };
    });
    const sorted = [...points].sort((l, r) => l.depth - r.depth);
    for (const { x, y, depth, i, r } of sorted) {
      const prev = points[(i + count - 1) % count],
        next = points[(i + 1) % count];
      const dx = next.x - prev.x,
        dy = next.y - prev.y,
        dz = next.depth - prev.depth;
      const rot = Math.atan2(dy, dx),
        q = Math.max(0.105, Math.abs(dz) / hypot(dx, dy, dz));
      const g = ctx.createLinearGradient(
        x - r * 0.46,
        y - r * 0.89,
        x + r * 0.46,
        y + r * 0.89
      );
      g.addColorStop(0, "#fff4c6");
      g.addColorStop(0.09, "#ffb15e");
      g.addColorStop(0.24, "#ff5914");
      g.addColorStop(0.49, "#bd2906");
      g.addColorStop(0.72, "#460f0c");
      g.addColorStop(0.88, "#1d0c10");
      g.addColorStop(1, "#ff7026");
      ctx.beginPath();
      ctx.ellipse(x, y, r * q, r, rot, 0, PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.fillStyle = "rgba(16,3,4," + 0.65 * clamp(0.44 - depth * 0.61) + ")";
      ctx.fill();
      ctx.strokeStyle = depth < -0.4 ? "#ff632670" : "#ffad68cd";
      ctx.lineWidth = 0.0045;
      ctx.stroke();
    }
  }
  function layout() {
    const rect = root.getBoundingClientRect();
    progress = 2 * clamp(-rect.top / (root.offsetHeight - pin.offsetHeight));
    const i = Math.round(progress);
    if (i !== step) {
      step = i;
      select(i);
    }
    const p = reduced.matches ? i : progress;
    const side = smooth(p) - smooth(p - 1);
    root.style.setProperty("--side", String(side));
    root.style.setProperty("--p", String(p));
    root.style.setProperty(
      "--zoom",
      String(reduced.matches ? 0 : Math.sin(progress * PI) ** 2)
    );
    for (let n = 0; n < 3; n++) {
      const d = p - n;
      root.style.setProperty(
        "--alpha" + n,
        String(1 - smooth((Math.abs(d) - 0.16) / 0.31))
      );
      root.style.setProperty(
        "--shift" + n,
        String(Math.max(-1, Math.min(1, d)))
      );
    }
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    if (!visible) return;
    const moving = !reduced.matches && root.dataset.paused !== "true";
    if (moving) clock += Math.min(40, now - last) / 1000;
    last = now;
    angle += (target - angle) * 0.13;
    tilt += (up - tilt) * 0.13;
    render();
    if (moving || Math.abs(target - angle) + Math.abs(up - tilt) > 0.002)
      frame = requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(() => {
    canvas.width = canvas.height = Math.min(
      1200,
      Math.round(canvas.clientWidth * devicePixelRatio)
    );
    layout();
  });
  resize.observe(canvas);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    layout();
  });
  view.observe(pin);
  const observer = new MutationObserver(layout);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-paused"],
  });
  function move(e: PointerEvent) {
    if (drag !== null) {
      target += (e.clientX - drag) * 0.013;
      drag = e.clientX;
    } else if (
      !reduced.matches &&
      root.dataset.paused !== "true" &&
      e.pointerType === "mouse"
    ) {
      const x = e.clientX / innerWidth - 0.5,
        y = e.clientY / innerHeight - 0.5;
      root.style.setProperty("--mx", String(x));
      root.style.setProperty("--my", String(y));
      up = y * 0.6;
    }
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  canvas.onpointerdown = (e) => {
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onlostpointercapture = () => {
    drag = null;
  };
  pin.addEventListener("pointermove", move);
  window.addEventListener("scroll", layout, { passive: true });
  reduced.addEventListener("change", layout);
  layout();
  return () => {
    view.disconnect();
    resize.disconnect();
    observer.disconnect();
    cancelAnimationFrame(frame);
    canvas.onpointerdown = canvas.onlostpointercapture = null;
    pin.removeEventListener("pointermove", move);
    window.removeEventListener("scroll", layout);
    reduced.removeEventListener("change", layout);
  };
}
