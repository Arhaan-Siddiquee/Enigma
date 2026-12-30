import { ArrowUp, ArrowUpRight } from "lucide-react";

import { Brand, Launch, Mark, repository } from "./landing/Brand";
import Showcase from "./landing/Showcase";
import Hero from "./landing/Hero";
import Playground from "./landing/Playground";
import styles from "./landing/landing.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <Hero />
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
