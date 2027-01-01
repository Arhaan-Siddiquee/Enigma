import { useLayoutEffect, useRef, useState } from "react";

const tips = [
  [
    "Frame · F",
    "Draw a screen",
    "Press F and drag on the canvas to give your design a frame.",
  ],
  [
    "Open Studio tools",
    "Add motion",
    "Select a shape, then open Studio tools to try Motion nodes or Particles.",
  ],
  [
    "Present",
    "Try your design",
    "Press Play to preview the frame and test your interactions.",
  ],
];

export function QuickTour({ close }: { close: () => void }) {
  const [step, setStep] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const [target, title, text] = tips[step];
  useLayoutEffect(() => {
    const el = card.current!;
    const button = el
      .closest(".studio")!
      .querySelector<HTMLButtonElement>(`button[title="${target}"]`);
    if (!button) return;
    function position() {
      const box = button!.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const left = Math.max(
        10,
        Math.min(x - el.offsetWidth / 2, innerWidth - el.offsetWidth - 10)
      );
      const above = box.top > innerHeight / 2;
      el.style.left = left + "px";
      el.style.top =
        Math.max(8, above ? box.top - el.offsetHeight - 14 : box.bottom + 14) +
        "px";
      el.style.setProperty(
        "--tip",
        Math.max(16, Math.min(x - left, el.offsetWidth - 16)) + "px"
      );
      el.dataset.side = above ? "above" : "below";
    }
    button.classList.add("tourTarget");
    position();
    const observer = new ResizeObserver(position);
    observer.observe(el);
    observer.observe(button);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    function outside(event: Event) {
      if (!el.contains(event.target as Node)) close();
    }
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
      } else if (
        !["Tab", "Shift", "Control", "Alt", "Meta"].includes(event.key)
      )
        outside(event);
    }
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", key, true);
    return () => {
      observer.disconnect();
      button.classList.remove("tourTarget");
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [target, close]);
  return (
    <div ref={card} className='quickTour' role='region' aria-label='Quick tour'>
      <div aria-live='polite' aria-atomic='true'>
        <strong>
          <span>
            {step + 1} / {tips.length}
          </span>
          {title}
        </strong>
        <p>{text}</p>
      </div>
      <div className='row'>
        <button onClick={close}>Skip</button>
        <div className='grow' />
        {step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}
        <button
          className='primary'
          onClick={() =>
            step === tips.length - 1 ? close() : setStep(step + 1)
          }
        >
          {step === tips.length - 1 ? "Done" : "Next"}
        </button>
      </div>
    </div>
  );
}
