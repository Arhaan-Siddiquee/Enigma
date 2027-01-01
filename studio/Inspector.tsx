import { auth } from "./Access";
import { request } from "./cloud";
import { useState, useRef } from "react";
import { Editor } from "./useEditor";
import { Color, Block, Num, Pick, Field } from "./Controls";
import { N, presets, uid, family, bounds } from "./model";
import {
  customFont,
  fonts,
  google,
  choose,
  load,
  background,
  trace,
  reconstruct,
} from "./media";
import { source, download } from "./output";
import { boolean } from "./geometry";
import {
  AlignHorizontalJustifyStart,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  FlipHorizontal,
  FlipVertical,
  Link2,
  Unlink2,
} from "lucide-react";
const constraint = ["start", "end", "center", "stretch", "scale"];
export function Inspector({ e }: { e: Editor }) {
  const { doc, n, selected, change: set, edit, prefs, pref, open } = e;
  const [fmt, format] = useState("CSS");
  const num = (
    k: keyof N,
    label: string,
    v = 0,
    min = -10000,
    max = 10000,
    step = 1
  ) => (
    <Num
      key={k}
      label={label}
      value={Number(n[k] ?? v)}
      min={min}
      max={max}
      step={step}
      set={(value) =>
        set({
          [k]: value,
          ...(prefs.aspect && k === "w"
            ? { h: (n.h * value) / n.w }
            : prefs.aspect && k === "h"
              ? { w: (n.w * value) / n.h }
              : {}),
        })
      }
    />
  );
  const ratio = (k: keyof N, l: string, v = 0) => num(k, l, v, 0, 1, 0.01);
  const pick = (k: keyof N, l: string, choices: string[]) => (
    <Pick
      label={l}
      value={String(n[k] || choices[0])}
      choices={choices}
      set={(v) => set({ [k]: v })}
    />
  );
  const check = (k: keyof N, l: string) => (
    <button className={n[k] ? "on" : ""} onClick={() => set({ [k]: !n[k] })}>
      {l}
    </button>
  );
  const ref = (k: keyof N, l: string, list: N[]) => (
    <label className='pick'>
      {l}
      <select
        aria-label={l}
        value={String(n[k] || "")}
        onChange={(ev) => set({ [k]: ev.target.value || undefined })}
      >
        <option value=''>None</option>
        {list.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name}
          </option>
        ))}
      </select>
    </label>
  );
  const pad = n?.pad || [0, 0, 0, 0],
    corners = n?.corners || Array(4).fill(n?.r);
  const frames = e.nodes.filter((v) => v.kind === "frame"),
    code = e.tab === "Inspect" && n ? source(doc, n.id, fmt) : "";
  return (
    <>
      <div className='tabs'>
        {["Design", "Prototype", "Inspect"].map((t) => (
          <button
            key={t}
            className={t === e.tab ? "active" : ""}
            onClick={() => e.setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {!n ? (
        <>
          <section>
            <h4>Workspace</h4>
            <Pick
              label='Interface'
              choices={["dark", "light", "system"]}
              value={prefs.theme}
              set={(theme) => pref({ theme })}
            />
            <div className='row'>
              {(
                ["snap", "pixel", "rulers", "guides", "lockGuides"] as const
              ).map((k, i) => (
                <button
                  className={prefs[k] ? "on" : ""}
                  key={k}
                  onClick={() => pref({ [k]: !prefs[k] })}
                >
                  {["Snap", "Pixels", "Rulers", "Guides", "Lock guides"][i]}
                </button>
              ))}
            </div>
            <div className='grid2'>
              {(["threshold", "grid", "eraser", "min", "max"] as const).map(
                (k, i) => (
                  <Num
                    key={k}
                    label={
                      ["Snap px", "Grid", "Eraser", "Min zoom", "Max zoom"][i]
                    }
                    value={prefs[k]}
                    min={i === 3 ? 0.01 : i === 4 ? 1 : 0}
                    max={i === 3 ? 1 : i === 4 ? 80 : 500}
                    step={i === 3 ? 0.01 : 1}
                    set={(v) => pref({ [k]: v })}
                  />
                )
              )}
            </div>
          </section>
          <section>
            <h4>Frame presets</h4>
            {Object.entries(presets).map(([name, [w, h]]) => (
              <button
                className='spread'
                key={name}
                onClick={() => {
                  const v = e.create("frame", { name, w, h, clip: true });
                  e.fit([v]);
                }}
              >
                {name}
                <small>
                  {w} × {h}
                </small>
              </button>
            ))}
          </section>
          <section>
            <button onClick={() => open("Audit")}>
              Design & accessibility audit
            </button>
            <button onClick={() => open("Shortcuts")}>
              Keyboard shortcuts
            </button>
          </section>
        </>
      ) : e.tab === "Inspect" ? (
        <section>
          <h4>{n.name}</h4>
          <Pick
            label='Format'
            choices={["CSS", "HTML", "React", "TSX", "Tailwind"]}
            value={fmt}
            set={format}
          />
          <pre>{code}</pre>
          <button onClick={() => navigator.clipboard.writeText(code)}>
            Copy code
          </button>
          <button
            onClick={() =>
              download(
                new Blob([code]),
                "design." +
                  ({ React: "jsx", Tailwind: "html" }[fmt] || fmt.toLowerCase())
              )
            }
          >
            Download
          </button>
          <p>
            Layout and styling starter. Review vectors, fonts, effects and
            interactions manually.
          </p>
          <button onClick={() => open("Sync")}>Sync generated file</button>
        </section>
      ) : e.tab === "Prototype" ? (
        <section>
          <h4>Interaction</h4>
          {n.kind === "frame" && check("start", "Starting frame")}
          {pick("trigger", "Trigger", [
            "click",
            "enter",
            "leave",
            "press",
            "drag",
            "key",
            "delay",
          ])}
          {n.trigger === "key" && (
            <Field
              label='Key'
              value={n.key || "Enter"}
              set={(key) => set({ key })}
            />
          )}
          {num("delay", "Delay ms", 0, 0, 60000)}
          {pick("action", "Action", ["go", "back", "link", "overlay", "close"])}
          {n.action === "link" ? (
            <Field
              label='HTTPS URL'
              value={n.url || ""}
              set={(url) => set({ url })}
            />
          ) : (
            (!n.action || ["go", "overlay"].includes(n.action)) &&
            ref("target", "Destination", frames)
          )}
          {pick("transition", "Transition", [
            "instant",
            "fade",
            "slide",
            "smart",
            "spring",
          ])}
          {num("duration", "Duration ms", 300, 0, 10000)}
          {pick("ease", "Easing", [
            "ease",
            "linear",
            "ease-in",
            "ease-out",
            "ease-in-out",
          ])}
          {n.kind === "frame" &&
            pick("scroll", "Overflow", [
              "none",
              "vertical",
              "horizontal",
              "both",
            ])}
          <button
            onClick={() =>
              set({
                target: undefined,
                action: undefined,
                url: undefined,
                trigger: undefined,
              })
            }
          >
            Remove interaction
          </button>
          <button onClick={() => open("Present")}>Play flow</button>
        </section>
      ) : (
        <>
          <section>
            <h4>
              {selected.length > 1 ? selected.length + " selected" : n.name}
            </h4>
            <div className='row tight'>
              {[
                AlignHorizontalJustifyStart,
                AlignHorizontalJustifyCenter,
                AlignHorizontalJustifyEnd,
                AlignVerticalJustifyStart,
                AlignVerticalJustifyCenter,
                AlignVerticalJustifyEnd,
              ].map((Icon, i) => (
                <button
                  key={i}
                  title={
                    ["Left", "Center X", "Right", "Top", "Center Y", "Bottom"][
                      i
                    ]
                  }
                  onClick={() => e.align(i < 3 ? "x" : "y", (i % 3) / 2)}
                >
                  <Icon />
                </button>
              ))}
              <button
                title='Lock aspect ratio'
                onClick={() => pref({ aspect: !prefs.aspect })}
              >
                {prefs.aspect ? <Link2 /> : <Unlink2 />}
              </button>
            </div>
            <div className='grid2'>
              {num("x", "X")}
              {num("y", "Y")}
              {num("w", "W", 1, 0.01, 100000)}
              {num("h", "H", 1, 0.01, 100000)}
              {num("angle", "°")}
              {num("r", "Radius", 0, 0)}
            </div>
            <div className='row'>
              <button
                title='Flip horizontal'
                onClick={() => set({ flipX: !n.flipX })}
              >
                <FlipHorizontal />
              </button>
              <button
                title='Flip vertical'
                onClick={() => set({ flipY: !n.flipY })}
              >
                <FlipVertical />
              </button>
              <button
                onClick={() =>
                  set({
                    x: Math.round(n.x),
                    y: Math.round(n.y),
                    w: Math.max(1, Math.round(n.w)),
                    h: Math.max(1, Math.round(n.h)),
                  })
                }
              >
                Round
              </button>
              {check("clip", "Clip")}
            </div>
            {selected.length > 1 && (
              <div className='row'>
                <button onClick={() => e.group()}>Group</button>
                <button onClick={() => e.group("frame")}>Frame</button>
                <button onClick={() => e.align("x", -1)}>Space X</button>
                <button onClick={() => e.align("y", -1)}>Space Y</button>
              </div>
            )}
          </section>
          {n.kind === "text" && <Typography e={e} />}
          {n.kind === "image" && <Images e={e} />}
          <section>
            <h4>Appearance</h4>
            <div className='grid2'>
              {ratio("opacity", "Opacity", 1)}
              {ratio("alpha", "Fill α", 1)}
            </div>
            <Color
              label='Fill'
              value={n.fill}
              set={(fill) => set({ fill, alpha: n.alpha || 1 })}
            />
            <div className='swatches'>
              {[...new Set(e.nodes.map((v) => v.fill))]
                .slice(0, 20)
                .map((fill) => (
                  <button
                    key={fill}
                    style={{ background: fill }}
                    title={fill}
                    onClick={() => set({ fill })}
                  />
                ))}
            </div>
            {pick("blend", "Blend", [
              "normal",
              "multiply",
              "screen",
              "overlay",
              "darken",
              "lighten",
              "color-dodge",
              "color-burn",
              "hard-light",
              "soft-light",
              "difference",
              "exclusion",
              "hue",
              "saturation",
              "color",
              "luminosity",
            ])}
          </section>
          <Block title='Gradient & fills'>
            <Pick
              label='Paint'
              choices={[
                "solid",
                "linear",
                "radial",
                "angular",
                "diamond",
                "mesh",
              ]}
              value={n.gradient || "solid"}
              set={(v) =>
                set({
                  gradient: v as N["gradient"],
                  stops: n.stops || [
                    { at: 0, color: n.fill, alpha: 1, x: 0, y: 0 },
                    { at: 1, color: "#ffad85", alpha: 1, x: 1, y: 1 },
                  ],
                })
              }
            />
            {n.gradient !== "solid" && n.stops && (
              <>
                {num("direction", "Angle")}
                {n.stops.map((s, i) => (
                  <div key={i}>
                    <Color
                      value={s.color}
                      set={(color) =>
                        set({
                          stops: n.stops!.map((k) =>
                            k === s ? { ...s, color } : k
                          ),
                        })
                      }
                    />
                    <div className='grid2'>
                      {(["at", "alpha"] as const).map((k) => (
                        <Num
                          key={k}
                          label={k}
                          value={s[k]}
                          min={0}
                          max={1}
                          step={0.01}
                          set={(v) =>
                            set({
                              stops: n.stops!.map((a) =>
                                a === s ? { ...s, [k]: v } : a
                              ),
                            })
                          }
                        />
                      ))}
                    </div>
                    {n.stops!.length > 2 && (
                      <button
                        onClick={() =>
                          set({ stops: n.stops!.filter((k) => k !== s) })
                        }
                      >
                        Remove stop
                      </button>
                    )}
                  </div>
                ))}
                <button
                  onClick={() =>
                    set({
                      stops: [
                        ...n.stops!,
                        { at: 0.5, color: "#ffffff", alpha: 1, x: 0.5, y: 0.5 },
                      ].sort((a, b) => a.at - b.at),
                    })
                  }
                >
                  Add stop
                </button>
                <button
                  onClick={() =>
                    set({
                      stops: n
                        .stops!.map((s) => ({
                          ...s,
                          at: 1 - s.at,
                          x: 1 - s.x,
                          y: 1 - s.y,
                        }))
                        .reverse(),
                    })
                  }
                >
                  Reverse
                </button>
              </>
            )}
            {n.fills?.map((s, i) => (
              <div key={i}>
                <Color
                  value={s.color}
                  set={(color) =>
                    set({
                      fills: n.fills!.map((a) =>
                        a === s ? { ...a, color } : a
                      ),
                    })
                  }
                />
                <Num
                  label='Opacity'
                  value={s.alpha}
                  step={0.01}
                  min={0}
                  max={1}
                  set={(alpha) =>
                    set({
                      fills: n.fills!.map((a) =>
                        a === s ? { ...a, alpha } : a
                      ),
                    })
                  }
                />
                <button
                  onClick={() =>
                    set({
                      fills: n.fills!.map((a) =>
                        a === s ? { ...a, visible: !a.visible } : a
                      ),
                    })
                  }
                >
                  {s.visible ? "Hide" : "Show"}
                </button>
                <button
                  onClick={() =>
                    set({ fills: n.fills!.filter((a) => a !== s) })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              onClick={() =>
                set({
                  fills: [
                    ...(n.fills || []),
                    { color: "#ffffff", alpha: 0.25, visible: true },
                  ],
                })
              }
            >
              Add solid fill
            </button>
          </Block>
          <Block title='Stroke & corners'>
            <Color
              label='Stroke'
              value={n.stroke}
              set={(stroke) => set({ stroke, sw: n.sw || 1 })}
            />
            {num("sw", "Weight", 0, 0)}
            <Field
              label='Dash pattern'
              value={n.dash || ""}
              set={(dash) => set({ dash })}
            />
            {pick("cap", "Cap", ["butt", "round", "square"])}
            {pick("join", "Join", ["miter", "round", "bevel"])}
            <div className='grid2'>
              {["TL", "TR", "BR", "BL"].map((label, i) => (
                <Num
                  key={i}
                  label={label}
                  value={corners[i]}
                  min={0}
                  set={(v) =>
                    set({
                      corners: corners.map((x: number, j: number) =>
                        i === j ? v : x
                      ),
                    })
                  }
                />
              ))}
            </div>
            <button onClick={() => set({ corners: undefined })}>
              Link corners
            </button>
            {ratio("smooth", "Smoothing")}
          </Block>
          <Block title='Effects & glass'>
            {num("blur", "Layer blur", 0, 0, 500)}
            {num("glass", "Backdrop blur", 0, 0, 100)}
            {num("light", "Light °", 135)}
            {n.shadows?.map((s, i) => {
              const update = (p: Partial<typeof s>) =>
                set({
                  shadows: n.shadows!.map((a) =>
                    a === s ? { ...s, ...p } : a
                  ),
                });
              return (
                <div key={i}>
                  <Color value={s.color} set={(color) => update({ color })} />
                  <div className='grid2'>
                    {(["x", "y", "blur", "spread", "alpha"] as const).map(
                      (k) => (
                        <Num
                          label={k}
                          key={k}
                          value={s[k]}
                          min={k === "x" || k === "y" ? -500 : 0}
                          max={k === "alpha" ? 1 : 500}
                          step={k === "alpha" ? 0.01 : 1}
                          set={(v) => update({ [k]: v })}
                        />
                      )
                    )}
                  </div>
                  <button onClick={() => update({ inset: !s.inset })}>
                    {s.inset ? "Inset" : "Drop"}
                  </button>
                  <button
                    onClick={() =>
                      set({ shadows: n.shadows!.filter((a) => a !== s) })
                    }
                  >
                    Remove
                  </button>
                </div>
              );
            })}
            <button
              onClick={() =>
                set({
                  shadows: [
                    ...(n.shadows || []),
                    {
                      x: 0,
                      y: 6,
                      blur: 12,
                      spread: 0,
                      color: "#000000",
                      alpha: 0.25,
                      inset: false,
                    },
                  ],
                })
              }
            >
              Add shadow
            </button>
          </Block>
          <Block title='Texture'>
            {pick("texture", "Pattern", [
              "none",
              "grain",
              "noise",
              "halftone",
              "paper",
              "dither",
              "dots",
              "fractal",
              "clouds",
              "organic",
              "marble",
              "fabric",
              "metal",
            ])}
            {num("seed", "Seed", 1)}
            {num("scale", "Tile", 100, 2)}
            {ratio("intensity", "Opacity", 0.4)}
            <Color value={n.ink || "#000000"} set={(ink) => set({ ink })} />
          </Block>
          <Block title='Auto layout' show={!!n.layout}>
            {pick("layout", "Direction", ["free", "horizontal", "vertical"])}
            {pick("widthMode", "Width", ["fixed", "hug", "fill"])}
            {pick("heightMode", "Height", ["fixed", "hug", "fill"])}
            {pick("align", "Align", ["start", "center", "end"])}
            {pick("justify", "Justify", ["start", "center", "end", "between"])}
            {check("wrap", "Wrap")}
            {check("absolute", "Absolute")}
            <div className='grid2'>
              {num("gap", "Gap", 12)}
              {num("crossGap", "Cross", 12)}
              {["Top", "Right", "Bottom", "Left"].map((l, i) => (
                <Num
                  key={i}
                  label={l}
                  value={pad[i]}
                  set={(v) =>
                    set({ pad: pad.map((x, j) => (j === i ? v : x)) })
                  }
                />
              ))}
            </div>
            <Num
              label='All sides'
              value={pad[0]}
              set={(v) => set({ pad: [v, v, v, v] })}
            />
          </Block>
          <Block title='Constraints & mask'>
            {pick("cx", "Horizontal", constraint)}
            {pick("cy", "Vertical", constraint)}
            {ref(
              "mask",
              "Mask",
              e.nodes.filter((v) => v.parent === n.id)
            )}
            {check("invert", "Invert")}
          </Block>
          {n.kind === "frame" && (
            <Block title='Layout grids'>
              {n.grids?.map((s, i) => {
                const update = (p: Partial<typeof s>) =>
                  set({
                    grids: n.grids!.map((a) => (a === s ? { ...s, ...p } : a)),
                  });
                return (
                  <div key={i}>
                    <Pick
                      label='Grid'
                      choices={["square", "columns", "rows"]}
                      value={s.type}
                      set={(v) => update({ type: v as typeof s.type })}
                    />
                    <Color value={s.color} set={(color) => update({ color })} />
                    <div className='grid2'>
                      {(["step", "margin", "gutter", "alpha"] as const).map(
                        (k) => (
                          <Num
                            label={k}
                            value={s[k]}
                            key={k}
                            min={k === "step" ? 1 : 0}
                            max={k === "alpha" ? 1 : 500}
                            step={k === "alpha" ? 0.01 : 1}
                            set={(v) => update({ [k]: v })}
                          />
                        )
                      )}
                    </div>
                    <button
                      onClick={() =>
                        set({ grids: n.grids!.filter((a) => a !== s) })
                      }
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
              <button
                onClick={() =>
                  set({
                    grids: [
                      ...(n.grids || []),
                      {
                        type: "square",
                        step: 12,
                        alpha: 0.2,
                        color: "#ff4455",
                        margin: 0,
                        gutter: 8,
                      },
                    ],
                  })
                }
              >
                Add grid
              </button>
            </Block>
          )}
          <Block
            title='Vector'
            show={
              selected.length > 1 ||
              ["star", "polygon", "ring", "arc", "pie", "path"].includes(n.kind)
            }
          >
            {["star", "polygon"].includes(n.kind) &&
              num("count", "Points", 5, 3, 100)}
            {["star", "ring"].includes(n.kind) && ratio("inner", "Inner", 0.5)}
            {["arc", "pie"].includes(n.kind) &&
              num("sweep", "Sweep", 220, 1, 359)}
            {n.points && (
              <>
                {check("closed", "Closed")}
                {n.points.slice(0, 50).map((p, i) => (
                  <div key={i} className='row'>
                    #{i + 1}
                    <button
                      onClick={() =>
                        set({
                          points: n.points!.map((a) =>
                            a === p
                              ? {
                                  x: p.x,
                                  y: p.y,
                                  ...(p.cx == null
                                    ? {
                                        cx: p.x + 25,
                                        cy: p.y,
                                        ix: p.x - 25,
                                        iy: p.y,
                                      }
                                    : {}),
                                }
                              : a
                          ),
                        })
                      }
                    >
                      Curve
                    </button>
                    <button
                      onClick={() =>
                        set({
                          points: n.points!.flatMap((a) =>
                            a === p ? [a, { x: a.x + 10, y: a.y + 10 }] : [a]
                          ),
                        })
                      }
                    >
                      +
                    </button>
                    <button
                      onClick={() =>
                        set({ points: n.points!.filter((a) => a !== p) })
                      }
                    >
                      −
                    </button>
                  </div>
                ))}
              </>
            )}
            {n.d && (
              <Field label='Path data' value={n.d} set={(d) => set({ d })} />
            )}
            {selected.length === 2 && (
              <Regions e={e} key={JSON.stringify(selected)} />
            )}
            {selected.length > 1 ? (
              (["unite", "subtract", "intersect", "exclude"] as const).map(
                (op) => (
                  <button
                    key={op}
                    onClick={async () => {
                      try {
                        if (
                          selected.some(
                            (v) =>
                              v.parent !== n.parent ||
                              e.locked(v) ||
                              e.nodes.some((c) => c.parent === v.id)
                          )
                        )
                          throw Error("Select unlocked sibling shapes");
                        const b = await boolean(selected, op);
                        edit((d) => {
                          d.nodes = d.nodes.filter(
                            (v) => !e.ids.includes(v.id)
                          );
                          d.nodes.push(b);
                        });
                        e.select([b.id]);
                      } catch (err) {
                        e.notify(String(err));
                      }
                    }}
                  >
                    {op}
                  </button>
                )
              )
            ) : (
              <p>Select sibling shapes to combine paths.</p>
            )}
          </Block>
          <Block title='Component & styles' show={!!n.main || !!n.instance}>
            {!n.instance && check("main", "Main component")}
            {n.main && (
              <>
                <button onClick={() => e.instance(n)}>Create instance</button>
                <Field
                  label='Component set'
                  value={n.componentSet || ""}
                  set={(componentSet) => set({ componentSet })}
                />
                <Field
                  label='Variant'
                  value={n.variant || ""}
                  set={(variant) => set({ variant })}
                />
              </>
            )}
            {n.instance && (
              <>
                <button
                  onClick={() => {
                    const v = doc.nodes.find((a) => a.id === n.instance);
                    if (v) {
                      e.go(v.page);
                      e.select([v.id]);
                    }
                  }}
                >
                  Go to main
                </button>
                <button onClick={() => set({ overrides: [] })}>Reset</button>
                <button
                  onClick={() =>
                    set({ instance: undefined, overrides: undefined }, [
                      ...family(e.nodes, [n.id]),
                    ])
                  }
                >
                  Detach
                </button>
                {n.componentSet && (
                  <label className='pick'>
                    Variant
                    <select
                      value={n.instance}
                      onChange={(ev) => set({ instance: ev.target.value })}
                    >
                      {doc.nodes
                        .filter(
                          (v) => v.main && v.componentSet === n.componentSet
                        )
                        .map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.variant || v.name}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                {ref(
                  "instance",
                  "Swap",
                  doc.nodes.filter((v) => v.main)
                )}
              </>
            )}
            <label className='pick'>
              Variable
              <select
                value={n.token || ""}
                onChange={(ev) => set({ token: ev.target.value || undefined })}
              >
                <option value=''>None</option>
                {doc.tokens.map((t) => (
                  <option value={t.id} key={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className='pick'>
              Style
              <select
                value={n.style || ""}
                onChange={(ev) => set({ style: ev.target.value || undefined })}
              >
                <option value=''>None</option>
                {doc.styles.map((t) => (
                  <option value={t.id} key={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={() => {
                const name = prompt("Style name", n.name);
                if (name) {
                  const {
                    fill,
                    stroke,
                    sw,
                    alpha,
                    gradient,
                    stops,
                    shadows,
                    font,
                    fontSize,
                    weight,
                    grids,
                  } = n;
                  edit((d) =>
                    d.styles.push({
                      id: uid(),
                      name,
                      props: {
                        fill,
                        stroke,
                        sw,
                        alpha,
                        gradient,
                        stops,
                        shadows,
                        font,
                        fontSize,
                        weight,
                        grids,
                      },
                    })
                  );
                }
              }}
            >
              Save style
            </button>
            <Field
              label='Accessible label'
              value={n.label || ""}
              set={(label) => set({ label })}
            />
          </Block>
          <section>
            <button onClick={() => open("Responsive")}>
              Responsive preview
            </button>
            <button onClick={() => open("Perspective")}>Perspective</button>
            <button onClick={() => open("Motion")}>Motion timeline</button>
          </section>
        </>
      )}
    </>
  );
}
function Typography({ e }: { e: Editor }) {
  const { n, change: set } = e,
    ref = useRef<HTMLTextAreaElement>(null),
    [query, search] = useState("");
  return (
    <section>
      <h4>Typography</h4>
      <textarea
        ref={ref}
        aria-label='Text'
        key={n.id}
        defaultValue={n.text}
        onBlur={(ev) => {
          if (ev.target.value !== n.text)
            set({ text: ev.target.value, runs: [] });
        }}
      />
      <input
        placeholder='Find font'
        value={query}
        onChange={(ev) => search(ev.target.value)}
      />
      <Pick
        label='Font'
        value={n.font || "Arial"}
        choices={Array.from(
          new Set([
            n.font || "Arial",
            ...fonts.filter((f) =>
              f.toLowerCase().includes(query.toLowerCase())
            ),
          ])
        )}
        set={(font) => {
          google(font);
          set({ font });
        }}
      />
      <button
        onClick={() =>
          choose(".ttf,.otf,.woff,.woff2", (f) => customFont(f, e), e.notify)
        }
      >
        Load local font
      </button>
      <div className='grid2'>
        {(
          [
            "fontSize",
            "weight",
            "spacing",
            "leading",
            "baseline",
            "offset",
          ] as const
        ).map((k, i) => (
          <Num
            key={k}
            label={
              ["Size", "Weight", "Tracking", "Line", "Baseline", "Path %"][i]
            }
            value={n[k] ?? [24, 400, 0, 1.25, 0, 0][i]}
            min={i === 2 || i === 4 ? -500 : 0.01}
            step={i === 3 ? 0.05 : i === 1 ? 100 : 1}
            set={(v) => set({ [k]: v })}
          />
        ))}
      </div>
      <Pick
        label='Align'
        choices={["start", "middle", "end"]}
        value={n.textAlign || "start"}
        set={(v) => set({ textAlign: v as N["textAlign"] })}
      />
      {(["italic", "underline", "strike", "uppercase", "reverse"] as const).map(
        (k) => (
          <button
            key={k}
            className={n[k] ? "on" : ""}
            onClick={() => set({ [k]: !n[k] })}
          >
            {k}
          </button>
        )
      )}
      <select
        aria-label='Text path'
        value={n.onPath || ""}
        onChange={(ev) => set({ onPath: ev.target.value || undefined })}
      >
        <option value=''>No text path</option>
        {e.nodes
          .filter((c) => c.kind === "path")
          .map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
      </select>
      <button
        onClick={() => {
          const { selectionStart: start, selectionEnd: end } = ref.current!;
          if (start === end)
            return e.notify("Select characters in the text field first");
          const color = prompt("Hex color", n.fill),
            font = prompt("Font", n.font || "Arial"),
            fontSize = Number(prompt("Size", String(n.fontSize || 24)));
          if (color && font && fontSize)
            set({
              runs: [
                ...(n.runs || []).filter(
                  (s) => s.end <= start || s.start >= end
                ),
                { start, end, color, font, fontSize },
              ].sort((a, b) => a.start - b.start),
            });
        }}
      >
        Style text range
      </button>
    </section>
  );
}
function Images({ e }: { e: Editor }) {
  const { data } = auth.useSession();
  const { n, change: set } = e,
    [status, progress] = useState(""),
    cancel = useRef<AbortController>(),
    [detail, D] = useState(64),
    [levels, L] = useState(3),
    [threshold, T] = useState(245);
  async function run(mode: string) {
    const controller = new AbortController();
    cancel.current = controller;
    progress("Processing…");
    try {
      if (mode === "portrait" || mode === "ocr")
        await request("assist", { nodes: [] });
      if (mode === "portrait") {
        const src = await background(n, progress, controller.signal);
        if (!controller.signal.aborted)
          set({ src, original: n.original || n.src }, [n.id]);
      } else {
        const result =
          mode === "ocr"
            ? await reconstruct(n, progress)
            : await trace(n, detail, levels, threshold);
        if (!controller.signal.aborted) e.add(result);
      }
    } catch (err) {
      e.notify(String(err).slice(0, 150));
    } finally {
      progress("");
    }
  }
  return (
    <section>
      <h4>Image</h4>
      <Pick
        label='Fit'
        choices={["fill", "fit", "tile", "crop"]}
        value={n.fit || "fill"}
        set={(v) => set({ fit: v as N["fit"] })}
      />
      <div className='grid2'>
        {(
          [
            "cropX",
            "cropY",
            "cropZoom",
            "cropAngle",
            "brightness",
            "contrast",
            "saturate",
            "temp",
            "gray",
            "tint",
            "exposure",
          ] as const
        ).map((k, i) => (
          <Num
            key={k}
            label={k}
            value={n[k] ?? ([2, 4, 5, 6].includes(i) ? 1 : 0)}
            min={i === 2 ? 0.01 : i >= 4 && i <= 8 ? 0 : -10000}
            step={i === 2 || i >= 4 ? 0.05 : 1}
            set={(v) => set({ [k]: v })}
          />
        ))}
      </div>
      <button
        onClick={() => choose("image/*", (f) => load(e, f, true), e.notify)}
      >
        Replace
      </button>
      <button
        onClick={() =>
          set({
            src: n.original || n.src,
            brightness: 1,
            contrast: 1,
            saturate: 1,
            gray: 0,
            temp: 0,
            tint: 0,
            exposure: 0,
            cropX: 0,
            cropY: 0,
            cropZoom: 1,
            cropAngle: 0,
          })
        }
      >
        Reset
      </button>
      <Num label='Detail' value={detail} min={8} max={180} set={D} />
      <Num label='Levels' value={levels} min={2} max={5} set={L} />
      <Num label='Threshold' value={threshold} min={0} max={255} set={T} />
      {status ? (
        <button onClick={() => cancel.current?.abort()}>
          {status} · Cancel
        </button>
      ) : (
        <>
          <button onClick={() => run("trace")}>Trace colors</button>
          {data?.user.emailVerified ? (
            <>
              <button onClick={() => run("ocr")}>Extract text & regions</button>
              <button onClick={() => run("portrait")}>Cut out person</button>
            </>
          ) : (
            <button onClick={() => e.open("Account")}>
              Sign in for screenshot and portrait tools
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Regions({ e }: { e: Editor }) {
  const [parts, show] = useState<N[]>([]),
    [keep, choose] = useState<string[]>([]),
    [busy, setBusy] = useState(false);
  const [a, b] = e.selected;
  const box = bounds(parts);
  const toggle = (id: string) =>
    choose((old) =>
      old.includes(id) ? old.filter((v) => v !== id) : [...old, id]
    );
  async function build() {
    setBusy(true);
    try {
      if (
        a.parent !== b.parent ||
        [a, b].some(
          (v) =>
            e.locked(v) ||
            e.nodes.some((c) => c.parent === v.id) ||
            ![
              "rect",
              "ellipse",
              "polygon",
              "star",
              "arrow",
              "path",
              "icon",
              "ring",
              "pie",
            ].includes(v.kind) ||
            (v.points && !v.closed)
        )
      )
        throw Error("Select two unlocked closed shapes in the same container");
      const overlap = await boolean([a, b], "intersect");
      const list = [overlap];
      for (const pair of [
        [a, b],
        [b, a],
      ]) {
        try {
          list.push(await boolean(pair, "subtract"));
        } catch (err) {
          if (!(err instanceof Error && err.message === "Empty region"))
            throw err;
        }
      }
      show(list);
      choose([overlap.id]);
    } catch (err) {
      e.notify(String(err));
    } finally {
      setBusy(false);
    }
  }
  async function apply() {
    setBusy(true);
    try {
      const chosen = parts.filter((v) => keep.includes(v.id));
      const result =
        chosen.length === 1 ? chosen[0] : await boolean(chosen, "unite");
      e.edit((d) => {
        d.nodes = d.nodes.filter((v) => v.id !== a.id && v.id !== b.id);
        d.nodes.push({ ...result, name: "Built path" });
      });
      e.select([result.id]);
    } catch (err) {
      e.notify(String(err));
    } finally {
      setBusy(false);
    }
  }
  if (!parts.length)
    return (
      <button disabled={busy} onClick={build}>
        Build regions
      </button>
    );
  return (
    <div>
      <p>Pick the pieces to keep</p>
      <svg
        width='100%'
        height={130}
        viewBox={[box.x, box.y, box.w, box.h].join(" ")}
      >
        {parts.map((v, i) => (
          <path
            key={v.id}
            d={v.d}
            transform={"translate(" + v.x + " " + v.y + ")"}
            fillRule='evenodd'
            stroke='#191925'
            vectorEffect='non-scaling-stroke'
            fill={keep.includes(v.id) ? "#998cff" : "#686875"}
            role='button'
            tabIndex={0}
            aria-label={"Region " + (i + 1)}
            aria-pressed={keep.includes(v.id)}
            onClick={() => toggle(v.id)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter") toggle(v.id);
            }}
          />
        ))}
      </svg>
      <button disabled={busy || !keep.length} onClick={apply}>
        Keep selected regions
      </button>
    </div>
  );
}
