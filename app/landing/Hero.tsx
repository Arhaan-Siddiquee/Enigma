"use client";

import Image from "next/image";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Brand, Launch, repository, Wordmark } from "./Brand";
import styles from "./landing.module.css";

const slides = [
  { art: "star", lines: ["Design in private.", "Create together."] },
  { art: "layers", lines: ["Build your design", "layer by layer."] },
  { art: "cursor", lines: ["Invite your team.", "Control access."] },
];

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
        <a href='#features'>Features</a>
        <a href='#studio'>Studio</a>
        <a href='#playground'>Playground</a>
        <a href={repository} target='_blank' rel='noopener noreferrer'>
          GitHub <ArrowUpRight size={15} aria-hidden='true' />
        </a>
      </nav>
      <div className={styles.actions}>
        <a href='/editor?account=1'>Sign in</a>
        <Launch compact />
      </div>
    </header>
  );
}

function Cursor({ name, className }: { name: string; className: string }) {
  return (
    <div aria-hidden='true' className={className}>
      <div className={styles.pointer}>
        <svg width='26' height='28' viewBox='0 0 26 28'>
          <path
            d='M2 2L24 13L14 16L10 26Z'
            stroke='white'
            strokeWidth='2'
            strokeLinejoin='round'
            fill='currentColor'
          />
        </svg>
        <span>{name}</span>
      </div>
    </div>
  );
}

export default function Hero() {
  const [index, setIndex] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const slide = slides[index];
  const swipeStart = useRef<number | null>(null);

  useEffect(() => {
    const node = stage.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(([entry]) => {
      node.dataset.paused = String(!entry.isIntersecting);
    });
    observer.observe(node);
    let frame = 0;
    function paint() {
      frame = 0;
      const y = reduced.matches
        ? 0
        : Math.min(window.scrollY, node.offsetHeight);
      node.style.setProperty("--depth", y + "px");
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    paint();
    window.addEventListener("scroll", scroll, { passive: true });
    reduced.addEventListener("change", paint);

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || reduced.matches) return;
      const bounds = node.getBoundingClientRect();
      node.style.setProperty(
        "--x",
        String((event.clientX - bounds.left) / bounds.width - 0.5)
      );
      node.style.setProperty(
        "--y",
        String((event.clientY - bounds.top) / bounds.height - 0.5)
      );
    }

    function reset() {
      node.style.removeProperty("--x");
      node.style.removeProperty("--y");
    }

    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", reset);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      reduced.removeEventListener("change", paint);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", reset);
    };
  }, []);

  function cycle(direction: number) {
    setIndex(
      (current) => (current + direction + slides.length) % slides.length
    );
  }

  return (
    <section
      id='overview'
      className={styles.overview}
      aria-label='Enigma overview'
    >
      <Navigation />
      <div
        className={styles.hero}
        ref={stage}
        onPointerDown={(event) => {
          if (
            event.isPrimary &&
            event.pointerType === "touch" &&
            !(event.target as Element).closest("a, button")
          ) {
            swipeStart.current = event.clientX;
          }
        }}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
        onPointerUp={(event) => {
          if (!event.isPrimary || swipeStart.current === null) return;
          const distance = swipeStart.current - event.clientX;
          swipeStart.current = null;
          if (Math.abs(distance) > 50) cycle(Math.sign(distance));
        }}
      >
        <div className={styles.grid} aria-hidden='true'>
          <i />
          <i />
          <i />
          <i />
        </div>
        <Wordmark />
        <div className={styles.sculpture}>
          <div className={styles.float}>
            <Image
              key={slide.art}
              src={`/landing/${slide.art}.webp`}
              alt=''
              width={1340}
              height={1340}
              priority={index === 0}
              unoptimized
              draggable={false}
            />
          </div>
        </div>
        <Cursor className={styles.leftCursor} name='Maya' />
        <Cursor className={styles.rightCursor} name='Alex' />
        <div className={styles.glass}>
          <div aria-live='polite' aria-atomic='true'>
            <p key={slide.art}>
              {slide.lines[0]}
              <br />
              {slide.lines[1]}
            </p>
          </div>
          <Launch />
        </div>
        <a className={styles.explore} href='#features'>
          <span>
            <ArrowDown size={18} aria-hidden='true' />
          </span>{" "}
          Scroll to explore
        </a>
        <div
          className={styles.controls}
          role='group'
          aria-label='Design slides'
        >
          <span>
            0{index + 1} <b>/</b> 0{slides.length}
          </span>
          <button aria-label='Previous slide' onClick={() => cycle(-1)}>
            <ArrowLeft size={19} />
          </button>
          <button aria-label='Next slide' onClick={() => cycle(1)}>
            <ArrowRight size={19} />
          </button>
        </div>
      </div>
    </section>
  );
}
