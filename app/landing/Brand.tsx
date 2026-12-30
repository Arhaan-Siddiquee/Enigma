import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Mark } from "@/components/Mark";
import styles from "./landing.module.css";

export { Mark };

export const repository = "https://github.com/Arhaan-Siddiquee/Enigma";

export function Brand() {
  return (
    <a href='#overview' className={styles.brand}>
      <Mark />
      Enigma
    </a>
  );
}

export function Launch({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href='/editor'
      prefetch={false}
      className={compact ? styles.open : styles.launch}
    >
      {compact ? "Open editor" : "Start designing"}{" "}
      <ArrowUpRight aria-hidden='true' size={19} />
    </Link>
  );
}
