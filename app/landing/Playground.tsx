"use client";

import { BringToFront, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";

import styles from "./landing.module.css";

const palette = {
  Tangerine: "#ff5819",
  Cream: "#ffedcf",
  Lilac: "#c0afff",
  Charcoal: "#27242c",
};

const initial = [
  { name: "Square", x: 32, y: 51, fill: palette.Lilac },
  { name: "Circle", x: 67, y: 44, fill: palette.Cream },
  { name: "Star", x: 49, y: 53, fill: palette.Tangerine },
];

type Shape = (typeof initial)[number];
const directions: Record<string, number[]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

export default function Playground() {
  const [shapes, setShapes] = useState(initial);
  const [active, setActive] = useState(initial[2].name);
  const selected = shapes.find((item) => item.name === active)!;
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);

  function update(name: string, patch: Partial<Shape>) {
    setShapes((items) =>
      items.map((item) => (item.name === name ? { ...item, ...patch } : item))
    );
  }

  function move(name: string, x: number, y: number) {
    update(name, {
      x: Math.max(16, Math.min(x, 84)),
      y: Math.max(25, Math.min(y, 75)),
    });
  }

  function position(event: React.PointerEvent) {
    const bounds = board.current!.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * 100,
      y: ((event.clientY - bounds.top) / bounds.height) * 100,
    };
  }

  return (
    <div className={styles.demo}>
      <div
        className={styles.board}
        ref={board}
        role='group'
        aria-label='Sample canvas'
      >
        {shapes.map(({ name, x, y, fill }) => (
          <button
            key={name}
            aria-label={name}
            aria-pressed={active === name}
            style={{ left: `${x}%`, top: `${y}%`, color: fill }}
            onClick={() => setActive(name)}
            onFocus={() => setActive(name)}
            onKeyDown={(event) => {
              const delta = directions[event.key];
              if (!delta) return;
              event.preventDefault();
              const step = event.shiftKey ? 5 : 1;
              move(name, x + delta[0] * step, y + delta[1] * step);
            }}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              setActive(name);
              const point = position(event);
              drag.current = {
                id: event.pointerId,
                dx: point.x - x,
                dy: point.y - y,
              };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (drag.current?.id !== event.pointerId) return;
              const point = position(event);
              move(name, point.x - drag.current.dx, point.y - drag.current.dy);
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          >
            <svg viewBox='0 0 100 100' fill='currentColor' aria-hidden='true'>
              {name === "Square" && <rect width='100' height='100' rx='12' />}
              {name === "Circle" && <circle cx='50' cy='50' r='50' />}
              {name === "Star" &&
                [0, 45, 90, 135].map((angle) => (
                  <rect
                    key={angle}
                    x='40'
                    width='20'
                    height='100'
                    transform={`rotate(${angle} 50 50)`}
                  />
                ))}
            </svg>
            {active === name && (
              <span aria-hidden='true'>
                <i />
                <i />
                <i />
                <i />
              </span>
            )}
          </button>
        ))}
      </div>
      <div className={styles.tools} role='group' aria-label='Shape controls'>
        <span>{active}</span>
        {Object.entries(palette).map(([name, color]) => (
          <button
            key={name}
            style={{ color }}
            aria-label={`Fill ${name.toLowerCase()}`}
            aria-pressed={selected.fill === color}
            onClick={() => update(active, { fill: color })}
          />
        ))}
        <button
          title='Bring to front'
          aria-label='Bring to front'
          onClick={() => {
            setShapes([
              ...shapes.filter((shape) => shape.name !== active),
              selected,
            ]);
          }}
        >
          <BringToFront size={20} />
        </button>
        <button
          title='Reset canvas'
          aria-label='Reset canvas'
          onClick={() => {
            setShapes(initial);
            setActive(initial[2].name);
          }}
        >
          <RotateCcw size={19} />
        </button>
      </div>
    </div>
  );
}
