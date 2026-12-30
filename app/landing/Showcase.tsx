"use client";
import { useEffect, useRef, useState } from "react";
import {
  Boxes,
  MoveHorizontal,
  Waypoints,
  KeyRound,
  ChevronRight,
} from "lucide-react";
import { Mark } from "./Brand";
import s from "./showcase.module.css";

const chapters = [
  {
    name: "Layers & paths",
    icon: Boxes,
    copy: "Draw Bézier paths, combine shapes and keep just the regions you want. Pull the artwork apart to see how the layers fit.",
    control: "Layer separation",
  },
  {
    name: "Responsive layouts",
    icon: MoveHorizontal,
    copy: "Set padding, gaps and constraints. Drag the width to watch the content rearrange as the frame gets smaller.",
    control: "Frame width",
  },
  {
    name: "Motion & prototypes",
    icon: Waypoints,
    copy: "Link frames, add transitions or animate individual layers. Scrub through a keyframe animation, then record your own as WebM.",
    control: "Playhead",
  },
  {
    name: "Private reviews",
    icon: KeyRound,
    copy: "Start on your device. Invite verified accounts to edit or view a private cloud copy. Turn on a read-only link when you’re ready.",
    control: "Viewing angle",
  },
];
export default function Showcase() {
  const ref = useRef<HTMLElement>(null);
  const [active, select] = useState(0),
    [amount, set] = useState(62);
  useEffect(() => {
    const el = ref.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function update() {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const y = reduced.matches
        ? 0
        : Math.max(
            -1,
            Math.min(
              1,
              (rect.top + rect.height / 2 - innerHeight / 2) / innerHeight
            )
          );
      el.style.setProperty("--drift", String(y));
      el.style.setProperty(
        "--travel",
        String(
          reduced.matches
            ? 0
            : Math.max(0, Math.min(1, 1 - rect.top / innerHeight))
        )
      );
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", scroll, { passive: true });
    reduced.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      reduced.removeEventListener("change", update);
    };
  }, []);
  const chapter = chapters[active];
  const values = {
    "--lift": active === 0 ? amount * 1.2 + "px" : "0px",
    "--width": active === 1 ? 52 + amount * 0.48 + "%" : "100%",
    "--angle":
      active === 3
        ? (amount - 50) * 0.85 + "deg"
        : active === 0
          ? "-20deg"
          : "-5deg",
    "--beat": active === 2 ? amount / 100 : 0.45,
  } as React.CSSProperties;
  return (
    <section
      className={s.showcase}
      ref={ref}
      id='studio'
      aria-label='Interactive feature tour'
    >
      <div className={s.ribbon} aria-hidden='true'>
        <div>
          {Array.from({ length: 3 }, (_, i) => (
            <span key={i}>
              Draw <Mark /> <i>Prototype</i> <Mark /> Animate <Mark />{" "}
              <i>Export</i> <Mark />
            </span>
          ))}
        </div>
      </div>
      <div className={s.info}>
        <div className={s.eyebrow}>
          <Mark /> Inside the editor
        </div>
        <h2>Take it apart.</h2>
        <div className={s.choices}>
          {chapters.map(({ name, copy, icon: Icon }, i) => (
            <button
              key={name}
              aria-pressed={i === active}
              onClick={() => {
                select(i);
                set(i === 0 ? 62 : i === 1 ? 80 : i === 2 ? 35 : 52);
              }}
            >
              <span>
                <Icon size={19} />
                {name}
                <ChevronRight size={18} />
              </span>
              {active === i && <p>{copy}</p>}
            </button>
          ))}
        </div>
      </div>
      <div
        className={s.lab}
        style={values}
        data-step={active}
        onPointerMove={(ev) => {
          if (
            ev.pointerType !== "mouse" ||
            matchMedia("(prefers-reduced-motion: reduce)").matches
          )
            return;
          const rect = ev.currentTarget.getBoundingClientRect();
          ev.currentTarget.style.setProperty(
            "--turn",
            String(((ev.clientX - rect.left) / rect.width - 0.5) * 16) + "deg"
          );
        }}
        onPointerLeave={(ev) => ev.currentTarget.style.removeProperty("--turn")}
      >
        <div className={s.caption}>
          <span>STUDY 0{active + 1} / 04</span>
          <span>ENIGMA &nbsp; ✳</span>
        </div>
        <div className={s.stage} aria-hidden='true'>
          <div className={s.deck}>
            <div className={s.sheet}>
              <div className={s.orbit} />
            </div>
            <div className={s.sheet}>
              <div className={s.rings}>
                {Array.from({ length: 15 }, (_, i) => (
                  <i key={i} style={{ "--i": i } as React.CSSProperties} />
                ))}
              </div>
            </div>
            <div className={s.sheet}>
              <div className={s.poster}>
                <div>
                  <Mark /> FORM / 08
                </div>
                <strong>Orbit</strong>
                <div>
                  SHAPE IN MOTION <span>↗</span>
                </div>
              </div>
              <b />
              <b />
              <b />
              <b />
            </div>
          </div>
          {active === 3 && (
            <div className={s.review}>
              <KeyRound size={15} /> Only invited people
            </div>
          )}
        </div>
        <label className={s.scrub}>
          <span>{chapter.control}</span>
          <input
            type='range'
            min='0'
            max='100'
            value={amount}
            onChange={(ev) => set(+ev.target.value)}
          />
          <output>{active === 2 ? amount * 20 + " ms" : amount + "%"}</output>
        </label>
      </div>
    </section>
  );
}
