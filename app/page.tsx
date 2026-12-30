import type { Metadata } from "next";
import { ArrowUp, ArrowUpRight } from "lucide-react";

import preview from "@/docs/demo.webp";
import { home } from "./site";
import { Brand, Launch, Mark, repository } from "./landing/Brand";
import Showcase from "./landing/Showcase";
import Hero from "./landing/Hero";
import Playground from "./landing/Playground";
import styles from "./landing/landing.module.css";

const title = "Enigma – Collaborative UI Design and Prototyping Tool";
const description =
  "Design interfaces, draw vectors and build interactive prototypes in your browser with Enigma. Start without an account or invite teammates to a private file.";
const image = {
  url: new URL(preview.src, home).href,
  width: preview.width,
  height: preview.height,
  alt: "Editing the Orbit interface and testing its prototype in Enigma",
};

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: home },
  openGraph: {
    type: "website",
    siteName: "Enigma",
    url: home,
    title,
    description,
    images: [image],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "Enigma",
      alternateName: "Enigma Design Studio",
      url: home,
    },
    {
      "@type": "WebApplication",
      name: "Enigma",
      url: home,
      description,
      applicationCategory: "DesignApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      screenshot: image.url,
      author: { "@type": "Person", name: "Arhaan Siddiquee" },
      sameAs: repository,
    },
  ],
};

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
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
    </main>
  );
}
