import Image from "next/image";
import { ArrowUp, ArrowUpRight } from "lucide-react";

import { Brand, Launch, Mark, repository } from "./landing/Brand";
import Hero from "./landing/Hero";
import Playground from "./landing/Playground";
import styles from "./landing/landing.module.css";

const features = [
  {
    art: "cursor",
    title: "Live cursors",
    text: "Watch teammates draw and move objects as you work on the same canvas.",
  },
  {
    art: "layers",
    title: "Shapes & layers",
    text: "Draw freehand, add text or images, then bring a layer forward or send it back.",
  },
  {
    art: "chat",
    title: "Pinned comments",
    text: "Drop a comment right where a detail needs attention. Reply in a thread.",
  },
  {
    art: "arrow",
    title: "PDF export",
    text: "Save the whole canvas as a PDF to share a snapshot of your work.",
  },
];

export default function Home() {
  return (
    <main className={styles.page}>
      <Hero />
      <section
        className={styles.features}
        id='features'
        aria-labelledby='features-title'
      >
        <div className={styles.sectionHead}>
          <div className={styles.label}>
            <Mark /> Features
          </div>
          <h2 id='features-title'>
            From first sketch
            <br />
            to shared design.
          </h2>
          <p>
            Enigma is a free, open-source design editor. Open it in your browser
            and share the editor link to work together.
          </p>
        </div>
        <div className={styles.cards}>
          {features.map(({ art, title, text }) => (
            <article key={art} className={styles.card}>
              <Image
                src={`/landing/${art}.webp`}
                width={300}
                height={300}
                alt=''
                unoptimized
              />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section
        id='playground'
        className={styles.playground}
        aria-labelledby='demo-title'
      >
        <div className={styles.intro}>
          <div className={styles.label}>
            <Mark /> Playground
          </div>
          <h2 id='demo-title'>Try the canvas.</h2>
          <p>
            Drag a shape or move it with the arrow keys. Change its color or
            bring it to the front.
          </p>
          <p>
            This demo stays on your device. The editor opens a shared canvas.
          </p>
          <Launch />
        </div>
        <Playground />
      </section>
      <footer className={styles.footer}>
        <Brand />
        <a href={repository} target='_blank' rel='noopener noreferrer'>
          GitHub <ArrowUpRight size={16} />
        </a>
        <a href='#overview'>
          Back to top <ArrowUp size={16} />
        </a>
      </footer>
    </main>
  );
}
