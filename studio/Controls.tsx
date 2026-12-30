import { useRef, useState, ReactNode } from "react";
export function Num({
  label,
  value,
  set,
  min = -100000,
  max = 100000,
  step = 1,
}: {
  label: string;
  value: number;
  set: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  const [draft, update] = useState<string>(),
    drag = useRef({ x: 0, v: 0 });
  function apply() {
    const match = draft?.match(/^(-?[\d.]+)\s*([+*/-])?\s*(-?[\d.]+)?$/);
    if (match) {
      const a = +match[1],
        b = +match[3],
        v =
          match[2] === "+"
            ? a + b
            : match[2] === "-"
              ? a - b
              : match[2] === "*"
                ? a * b
                : match[2] === "/"
                  ? a / b
                  : a;
      if (Number.isFinite(v) && v !== value)
        set(Math.min(max, Math.max(min, v)));
    }
    update(undefined);
  }
  return (
    <label className='num'>
      <span
        onPointerDown={(ev) => {
          drag.current = { x: ev.clientX, v: value };
          ev.currentTarget.setPointerCapture(ev.pointerId);
        }}
        onPointerMove={(ev) => {
          if (ev.currentTarget.hasPointerCapture(ev.pointerId))
            update(
              String(
                +(
                  drag.current.v +
                  (ev.clientX - drag.current.x) * step * (ev.shiftKey ? 0.1 : 1)
                ).toFixed(3)
              )
            );
        }}
        onPointerUp={apply}
      >
        {label}
      </span>
      <input
        aria-label={label}
        inputMode='decimal'
        value={draft ?? +value.toFixed(3)}
        onChange={(ev) => update(ev.target.value)}
        onBlur={apply}
        onKeyDown={(ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            ev.stopPropagation();
            ev.currentTarget.blur();
          }
          if (ev.key.startsWith("Arrow")) {
            ev.preventDefault();
            set(
              Math.min(
                max,
                Math.max(
                  min,
                  value +
                    step *
                      (ev.shiftKey ? 10 : 1) *
                      (ev.key === "ArrowUp" ? 1 : -1)
                )
              )
            );
          }
        }}
      />
    </label>
  );
}
export function Color({
  value,
  set,
  label = "Color",
}: {
  value: string;
  set: (s: string) => void;
  label?: string;
}) {
  const [draft, update] = useState<string>();
  function apply(v: string) {
    const c = document.createElement("canvas").getContext("2d")!;
    const color = /^[a-f0-9]{6}$/i.test(v) ? "#" + v : v;
    if (CSS.supports("color", color)) {
      c.fillStyle = color;
      c.fillRect(0, 0, 1, 1);
      set(
        "#" +
          Array.from(c.getImageData(0, 0, 1, 1).data.slice(0, 3))
            .map((v) => v.toString(16).padStart(2, "0"))
            .join("")
      );
    }
    update(undefined);
  }
  return (
    <div className='color'>
      <input
        aria-label={label + " picker"}
        type='color'
        value={value}
        onChange={(ev) => update(ev.target.value)}
        onBlur={(ev) => apply(ev.target.value)}
      />
      <input
        aria-label={label}
        value={draft ?? value}
        onChange={(ev) => update(ev.target.value)}
        onBlur={(ev) => apply(ev.target.value)}
        onKeyDown={(ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            ev.stopPropagation();
            ev.currentTarget.blur();
          }
        }}
      />
    </div>
  );
}
export function Pick({
  label,
  value,
  choices,
  set,
}: {
  label: string;
  value: string;
  choices: readonly string[];
  set: (v: string) => void;
}) {
  return (
    <label className='pick'>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(ev) => set(ev.target.value)}
      >
        {choices.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </label>
  );
}
export function Block({
  title,
  children,
  show = false,
}: {
  title: string;
  children: ReactNode;
  show?: boolean;
}) {
  return (
    <details open={show || undefined}>
      <summary>{title}</summary>
      {children}
    </details>
  );
}
export function Field({
  label,
  value,
  set,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
}) {
  return (
    <input
      aria-label={label}
      placeholder={label}
      key={value}
      defaultValue={value}
      onKeyDown={(ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ev.stopPropagation();
          ev.currentTarget.blur();
        }
      }}
      onBlur={(ev) => {
        if (ev.target.value !== value) set(ev.target.value);
      }}
    />
  );
}
