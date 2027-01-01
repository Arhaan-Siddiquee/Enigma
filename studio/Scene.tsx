import { Interactive, Run } from "./Runtime";
import { filterStack, project } from "./creative";
import React, { useId, useMemo } from "react";
import { N, tree, Box } from "./model";
import { lines } from "./layout";
import { shape, texture } from "./geometry";

export const matrix = (n: N) =>
  "translate(" +
  (n.x + n.w / 2) +
  " " +
  (n.y + n.h / 2) +
  ") rotate(" +
  n.angle +
  ") scale(" +
  (n.flipX ? -1 : 1) +
  " " +
  (n.flipY ? -1 : 1) +
  ") translate(" +
  -n.w / 2 +
  " " +
  -n.h / 2 +
  ")";
function outline(n: N) {
  return (
    <path
      d={shape(n)}
      transform={
        "scale(" + n.w / (n.vw || n.w) + " " + n.h / (n.vh || n.h) + ")"
      }
      fillRule='evenodd'
      clipRule='evenodd'
      vectorEffect='non-scaling-stroke'
    />
  );
}
type Context = {
  map: Map<string, N[]>;
  by: Map<string, N>;
  edit?: boolean;
  zoom: number;
};
function Layer({
  n,
  ctx,
  ghost = false,
}: {
  n: N;
  ctx: Context;
  ghost?: boolean;
}) {
  const runtime = React.useContext(Run);
  const id = "s" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const { w, h, kind, gradient: g, stops, shadows = [] } = n;
  const url = (suffix: string) => "url(#" + id + suffix + ")";
  const paint = useMemo(
    () =>
      g && ["mesh", "diamond", "angular"].includes(g) && stops
        ? texture(n, true)
        : "",
    [n, g, stops]
  );
  const tex = useMemo(
    () => (n.texture && n.texture !== "none" ? texture(n) : ""),
    [n]
  );
  if (n.hidden) return null;
  const kids = ctx.map.get(n.id) || [],
    mask = ctx.by.get(n.mask || ""),
    path = ctx.by.get(n.onPath || "");
  const scale = n.scale || 100,
    fs = n.fontSize || 24;
  const stopsUI = stops?.map((s, i) => (
    <stop key={i} offset={s.at} stopColor={s.color} stopOpacity={s.alpha} />
  ));
  const fill = g && g !== "solid" && stops ? url("g") : n.fill;
  const body = outline(n);
  const textX =
    n.textAlign === "middle" ? w / 2 : n.textAlign === "end" ? w : 0;
  const rich = () => {
    let at = 0;
    const result: React.ReactNode[] = [];
    for (const [i, r] of (n.runs || []).entries()) {
      result.push(
        n.text?.slice(at, r.start),
        <tspan
          key={i}
          fill={r.color}
          style={{ fontFamily: r.font, fontSize: r.fontSize }}
        >
          {n.text?.slice(r.start, r.end)}
        </tspan>
      );
      at = r.end;
    }
    result.push(n.text?.slice(at));
    return result;
  };
  const text = (
    <text
      textAnchor={n.textAlign}
      style={{
        fontFamily: n.font || "Arial",
        fontSize: fs,
        fontWeight: n.axes?.weight || n.weight || 400,
        fontKerning: n.axes?.kern === false ? "none" : "normal",
        fontVariationSettings: n.axes
          ? '"wdth" ' +
            n.axes.width +
            ', "wght" ' +
            n.axes.weight +
            ', "opsz" ' +
            n.axes.optical
          : undefined,
        fontFeatureSettings: n.axes
          ? '"liga" ' +
            Number(n.axes.liga) +
            ', "kern" ' +
            Number(n.axes.kern) +
            ', "tnum" ' +
            Number(n.axes.numbers)
          : undefined,
        fontStyle: n.italic ? "italic" : "normal",
        textDecoration: [
          n.underline ? "underline" : "",
          n.strike ? "line-through" : "",
        ].join(" "),
        letterSpacing: n.spacing || 0,
        whiteSpace: "pre",
      }}
    >
      {path ? (
        <textPath href={"#" + id + "path"} startOffset={(n.offset || 0) + "%"}>
          {n.text}
        </textPath>
      ) : n.runs?.length ? (
        <tspan x={textX} y={fs}>
          {rich()}
        </tspan>
      ) : (
        kind === "text" &&
        lines(n).rows.map((row, i) => (
          <tspan
            key={i}
            x={textX}
            y={fs + (n.baseline || 0) + i * (n.leading || 1.25) * fs}
          >
            {row}
          </tspan>
        ))
      )}
    </text>
  );
  const geometry = kind === "text" ? text : body;
  const alpha = kind === "image" ? 1 : n.alpha;
  return (
    <g
      data-node={ghost ? undefined : n.id}
      data-name={n.name}
      {...(runtime && !ghost && !n.field && (n.action || n.target || n.rule)
        ? {
            role: "button",
            tabIndex: 0,
            "aria-label": n.name,
            onKeyDown: (ev: React.KeyboardEvent) => {
              if (
                ev.target === ev.currentTarget &&
                (ev.key === "Enter" || ev.key === " ")
              ) {
                ev.preventDefault();
                ev.stopPropagation();
                runtime.activate(n);
              }
            },
          }
        : {})}
      transform={matrix(n)}
      opacity={n.opacity}
      style={{
        mixBlendMode: n.blend,
        pointerEvents: (n.locked && ctx.edit) || ghost ? "none" : undefined,
      }}
    >
      <defs>
        {n.refraction ? (
          <filter id={id + "lens"} colorInterpolationFilters='sRGB'>
            <feTurbulence
              type='fractalNoise'
              baseFrequency='.012'
              numOctaves='2'
              result='waves'
            />
            <feDisplacementMap
              in='SourceGraphic'
              in2='waves'
              scale={n.refraction}
              xChannelSelector='R'
              yChannelSelector='G'
              result='lens'
            />
            <feOffset in='lens' dx={n.refraction * 0.08} result='right' />
            <feColorMatrix
              in='right'
              values='1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'
              result='red'
            />
            <feColorMatrix
              in='lens'
              values='0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0'
              result='cyan'
            />
            <feBlend in='red' in2='cyan' mode='screen' />
          </filter>
        ) : null}
        {kind === "image" || n.clip || n.glass || tex ? (
          <clipPath id={id + "clip"}>{body}</clipPath>
        ) : null}
        {path && (
          <path
            d={shape(path)}
            id={id + "path"}
            transform={
              n.reverse ? "translate(" + w + " 0) scale(-1 1)" : undefined
            }
          />
        )}
        {g === "linear" && (
          <linearGradient
            id={id + "g"}
            gradientTransform={"rotate(" + (n.direction || 0) + " .5 .5)"}
          >
            {stopsUI}
          </linearGradient>
        )}
        {g === "radial" && (
          <radialGradient id={id + "g"}>{stopsUI}</radialGradient>
        )}
        {paint && (
          <pattern
            id={id + "g"}
            width={1}
            height={1}
            patternContentUnits='objectBoundingBox'
          >
            <image
              href={paint}
              width={1}
              height={1}
              preserveAspectRatio='none'
            />
          </pattern>
        )}
        {tex && (
          <pattern
            id={id + "tex"}
            patternUnits='userSpaceOnUse'
            width={scale}
            height={scale}
          >
            <image href={tex} width={scale} height={scale} />
          </pattern>
        )}
        {n.fit === "tile" && (
          <pattern
            id={id + "tile"}
            patternUnits='userSpaceOnUse'
            width={scale}
            height={scale}
          >
            <image
              href={n.src}
              width={scale}
              height={scale}
              preserveAspectRatio='xMidYMid slice'
            />
          </pattern>
        )}
        {mask && (
          <mask id={id + "mask"}>
            <rect width={w} height={h} fill={n.invert ? "white" : "black"} />
            <g
              transform={matrix(mask)}
              fill={n.invert ? "black" : "white"}
              opacity={mask.alpha * mask.opacity}
            >
              {outline(mask)}
            </g>
          </mask>
        )}
        {!!shadows.length && (
          <filter id={id + "fx"} x='-100%' y='-100%' width='300%' height='300%'>
            {shadows.map((s, i) => (
              <React.Fragment key={i}>
                <feMorphology
                  in='SourceAlpha'
                  operator={s.inset ? "erode" : "dilate"}
                  radius={Math.max(0, s.spread)}
                />
                <feGaussianBlur stdDeviation={s.blur / 2} />
                <feOffset dx={s.x} dy={s.y} result={"offset" + i} />
                {s.inset && (
                  <feComposite
                    in='SourceAlpha'
                    in2={"offset" + i}
                    operator='out'
                    result={"offset" + i}
                  />
                )}
                <feFlood floodColor={s.color} floodOpacity={s.alpha} />
                <feComposite
                  in2={"offset" + i}
                  operator='in'
                  result={"shadow" + i}
                />
              </React.Fragment>
            ))}
            <feMerge>
              {shadows.map(
                (s, i) => !s.inset && <feMergeNode key={i} in={"shadow" + i} />
              )}
              <feMergeNode in='SourceGraphic' />
              {shadows.map(
                (s, i) => s.inset && <feMergeNode key={i} in={"shadow" + i} />
              )}
            </feMerge>
          </filter>
        )}
      </defs>
      {ctx.edit && (kind === "frame" || kind === "section") && (
        <text
          data-helper=''
          y={-8 / ctx.zoom}
          style={{ fontSize: 12 / ctx.zoom }}
          fill='#9698aa'
        >
          {n.name}
        </text>
      )}
      <g
        style={{
          filter: filterStack(n),
          transform: project(n),
          transformOrigin: "0 0",
        }}
      >
        {n.glass ? (
          <foreignObject width={w} height={h} clipPath={url("clip")}>
            <div
              style={{
                width: "100%",
                height: "100%",
                backdropFilter:
                  (n.refraction ? url("lens") + " " : "") +
                  "blur(" +
                  n.glass +
                  "px)",
                background:
                  "linear-gradient(" +
                  (n.light || 135) +
                  "deg,#ffffff66,transparent 45%,#ffffff22)",
                boxShadow: "inset 0 0 2px white",
              }}
            />
          </foreignObject>
        ) : null}
        <g
          filter={shadows.length ? url("fx") : undefined}
          fill={kind === "image" ? "transparent" : fill}
          fillOpacity={alpha}
          stroke={n.sw ? n.stroke : "none"}
          strokeWidth={n.sw}
          strokeDasharray={n.dash || undefined}
          strokeLinecap={n.cap}
          strokeLinejoin={n.join}
        >
          {geometry}
          {kind === "image" && (
            <g
              clipPath={url("clip")}
              stroke='none'
              style={{
                filter:
                  "brightness(" +
                  (n.brightness ?? 1) * 2 ** (n.exposure || 0) +
                  ") contrast(" +
                  (n.contrast ?? 1) +
                  ") saturate(" +
                  (n.saturate ?? 1) +
                  ") sepia(" +
                  (n.temp || 0) +
                  ") hue-rotate(" +
                  (n.tint || 0) +
                  "deg) grayscale(" +
                  (n.gray || 0) +
                  ")",
              }}
            >
              {n.fit === "tile" ? (
                <rect width={w} height={h} fill={url("tile")} />
              ) : (
                <image
                  href={n.src}
                  x={n.cropX}
                  y={n.cropY}
                  width={w * (n.cropZoom || 1)}
                  height={h * (n.cropZoom || 1)}
                  transform={
                    "rotate(" +
                    (n.cropAngle || 0) +
                    " " +
                    w / 2 +
                    " " +
                    h / 2 +
                    ")"
                  }
                  preserveAspectRatio={
                    n.fit === "fit" ? "xMidYMid meet" : "xMidYMid slice"
                  }
                />
              )}
            </g>
          )}
          {n.fills?.map(
            (s, i) =>
              s.visible && (
                <g key={i} fill={s.color} fillOpacity={s.alpha} stroke='none'>
                  {geometry}
                </g>
              )
          )}
          {tex && (
            <g fill={url("tex")} fillOpacity={n.intensity ?? 0.4} stroke='none'>
              {geometry}
            </g>
          )}
        </g>
        {runtime && !ghost && (n.field || n.particles) && <Interactive n={n} />}
        {kind === "comment" && (
          <text x={8} y={20} fontSize={14}>
            {n.text}
          </text>
        )}
        <g
          clipPath={n.clip ? url("clip") : undefined}
          mask={mask ? url("mask") : undefined}
        >
          {kids.map(
            (c) =>
              c !== mask && <Layer n={c} key={c.id} ctx={ctx} ghost={ghost} />
          )}
        </g>
      </g>
      {ctx.edit &&
        n.grids?.map((s, i) => {
          const count = Math.min(100, Math.max(1, Math.floor(s.step))),
            vertical = s.type === "columns",
            span = ((vertical ? w : h) - 2 * s.margin + s.gutter) / count;
          return (
            <g
              key={i}
              data-helper=''
              pointerEvents='none'
              fill={s.color}
              opacity={s.alpha}
            >
              {s.type === "square" ? (
                <>
                  <pattern
                    id={id + i}
                    width={s.step}
                    height={s.step}
                    patternUnits='userSpaceOnUse'
                  >
                    <path
                      d={"M0 " + s.step + "V0H" + s.step}
                      fill='none'
                      stroke={s.color}
                    />
                  </pattern>
                  <rect width={w} height={h} fill={url(String(i))} />
                </>
              ) : (
                Array.from({ length: count }, (_, i) => (
                  <rect
                    key={i}
                    x={s.margin + (vertical ? span * i : 0)}
                    y={s.margin + (vertical ? 0 : span * i)}
                    width={Math.max(
                      0,
                      vertical ? span - s.gutter : w - 2 * s.margin
                    )}
                    height={Math.max(
                      0,
                      vertical ? h - 2 * s.margin : span - s.gutter
                    )}
                  />
                ))
              )}
            </g>
          );
        })}
    </g>
  );
}
export function Scene({
  nodes,
  root,
  edit,
  zoom = 1,
  view,
}: {
  nodes: N[];
  root?: string;
  edit?: boolean;
  zoom?: number;
  view?: Box;
}) {
  const ctx = useMemo(
    () => ({
      map: tree(nodes),
      by: new Map(nodes.map((n) => [n.id, n])),
      edit,
      zoom,
    }),
    [nodes, edit, zoom]
  );
  const roots = root
    ? nodes.filter((n) => n.id === root)
    : ctx.map.get("root") || [];
  return (
    <>
      {roots.map((n) =>
        view &&
        !n.angle &&
        !ctx.map.has(n.id) &&
        (n.x + n.w < view.x - 100 ||
          n.x > view.x + view.w + 100 ||
          n.y + n.h < view.y - 100 ||
          n.y > view.y + view.h + 100) ? null : (
          <Layer key={n.id} n={n} ctx={ctx} />
        )
      )}
    </>
  );
}
