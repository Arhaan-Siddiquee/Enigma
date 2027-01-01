"use client";
import {
  ArrowDown,
  Download,
  Menu,
  X,
  Play,
  Pause,
  MoveHorizontal,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Brand, Launch, Mark } from "./Brand";
import styles from "./landing.module.css";
import s from "./scene.module.css";
import { animate } from "./sculpture";
function Navigation() {
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  return (
    <header
      className={styles.header}
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) {
          setExpanded(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setExpanded(false);
      }}
    >
      <Brand />
      <button
        className={styles.menu}
        aria-label='Toggle navigation'
        aria-controls='navigation'
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        ref={toggle}
      >
        {expanded ? <X /> : <Menu />}
      </button>
      <nav
        id='navigation'
        aria-label='Main'
        data-expanded={expanded}
        onClick={() => setExpanded(false)}
      >
        <a href='#overview'>Overview</a>
        <a href='#features'>Process</a>
        <a href='#studio'>Studio</a>
        <a href='#playground'>Playground</a>
        <a
          href='/Enigma-Setup-x64.exe'
          download
          title='Download Enigma Studio for Windows x64'
        >
          Windows <Download size={15} aria-hidden='true' />
        </a>
      </nav>
      <div className={styles.actions}>
        <a href='/editor?account=1'>Sign in</a>
        <Launch compact />
      </div>
    </header>
  );
}

const acts = [
  [
    "Design in",
    "motion.",
    "Draw, prototype and animate on one canvas. Start in your browser, no account needed.",
    "Knot",
  ],
  [
    "Build in",
    "layers.",
    "Shape paths with Bézier curves, nest responsive frames and reuse components across screens.",
    "Helix",
  ],
  [
    "Share on",
    "your terms.",
    "Invite people to edit a private file or send a view-only link. You decide who gets in.",
    "Bloom",
  ],
];
export default function Hero() {
  const root = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [paused, pause] = useState(false),
    [index, set] = useState(0);
  useEffect(() => animate(root.current!, canvas.current!, set), []);
  function seek(i: number) {
    const el = root.current!;
    window.scrollTo({
      top:
        el.getBoundingClientRect().top +
        scrollY +
        ((el.offsetHeight - el.firstElementChild!.clientHeight) * i) / 2,
    });
  }
  return (
    <section id='overview' ref={root} className={s.run} data-paused={paused}>
      <div className={s.pin}>
        <Navigation />
        <div className={s.world}>
          <div className={s.flare} />
          <div className={s.field} />
          <div className={s.art}>
            <div className={s.orbit}>
              {Array.from({ length: 60 }, (_, i) => (
                <i key={i} style={{ transform: "rotate(" + i * 6 + "deg)" }} />
              ))}
            </div>
            <canvas ref={canvas} aria-hidden='true' />
            <span className={s.drag}>
              <MoveHorizontal size={16} /> Drag to rotate
            </span>
          </div>
          {acts.map(([title, word, body], i) => (
            <div className={s.copy} key={word} aria-hidden={index !== i}>
              <div className={s.kicker}>
                <Mark />{" "}
                {
                  ["Enigma design studio", "Vector & layout", "Collaboration"][
                    i
                  ]
                }
              </div>
              <h1>
                {title}
                <br />
                <em>{word}</em>
              </h1>
              <p>{body}</p>
              <div className={s.links}>
                <Launch />
                {i === 0 ? (
                  <a href='/demo.mp4'>
                    <Play size={15} fill='currentColor' />
                    Watch demo
                  </a>
                ) : (
                  <a href='#studio'>
                    Try the tools <ArrowDown size={16} />
                  </a>
                )}
              </div>
            </div>
          ))}
          <div className={s.rail}>
            <button
              onClick={() =>
                index < 2
                  ? seek(index + 1)
                  : document.getElementById("studio")?.scrollIntoView()
              }
            >
              <ArrowDown size={16} /> <span>Scroll to explore</span>
            </button>
            <div className={s.steps}>
              {acts.map((a, i) => (
                <button
                  key={a[3]}
                  aria-pressed={i === index}
                  onClick={() => seek(i)}
                >
                  0{i + 1} <span>{a[3]}</span>
                </button>
              ))}
            </div>
            <button
              className={s.pause}
              aria-label={paused ? "Resume animation" : "Pause animation"}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
          </div>
        </div>
        <div className={s.progress} />
      </div>
      <div className={s.anchor} id='features' />
    </section>
  );
}
