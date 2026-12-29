import Image from "next/image";
import { ArrowUp, ArrowUpRight } from "lucide-react";

import { Brand, Launch, Mark, repository } from "./landing/Brand";
import Showcase from "./landing/Showcase";
import Hero from "./landing/Hero";
import Playground from "./landing/Playground";
import styles from "./landing/landing.module.css";

const features = [
  {
    art: "cursor",
    title: "Private collaboration",
    text: "Invite editors by email, follow their cursors and share a read-only view.",
  },
  {
    art: "layers",
    title: "Layouts & components",
    text: "Nest frames, set auto layout, and reuse components with named variants.",
  },
  {
    art: "chat",
    title: "Prototypes & motion",
    text: "Wire screens together, preview transitions and animate layers on a timeline.",
  },
  {
    art: "arrow",
    title: "Export & handoff",
    text: "Inspect CSS, copy React snippets or export SVG, PDF, images and WebM.",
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
            Work locally without an account. Sign in when you want a private
            cloud copy and choose who can open it.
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
      <Showcase />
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
            This playground stays on your device. Open a fresh canvas to keep
            designing.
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
