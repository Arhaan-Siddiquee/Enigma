import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import styles from "./landing.module.css";

export const repository = "https://github.com/Arhaan-Siddiquee/Enigma";

export function Mark() {
  return (
    <svg
      aria-hidden='true'
      width='32'
      height='32'
      viewBox='0 0 32 32'
      fill='currentColor'
    >
      {[0, 45, 90, 135].map((angle) => (
        <rect
          key={angle}
          x='13.25'
          width='5.5'
          height='32'
          rx='.8'
          transform={`rotate(${angle} 16 16)`}
        />
      ))}
    </svg>
  );
}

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

// Fixed outlines keep the oversized wordmark aligned with the grid at any width.
export function Wordmark() {
  return (
    <h1 className={styles.title}>
      <span className='sr-only'>Enigma</span>
      <svg viewBox='0 0 1164 204' aria-hidden='true'>
        <defs>
          <linearGradient id='metal' x1='0' x2='0' y1='0' y2='1'>
            <stop stopColor='#fff9f5' />
            <stop offset='.58' stopColor='#e7d5cd' />
            <stop offset='1' stopColor='#bd8974' stopOpacity='.36' />
          </linearGradient>
        </defs>
        <g fill='url(#metal)' fillRule='evenodd'>
          <path d='M0 2H157V42H46V81H145V120H46V162H158V202H0Z' />
          <path d='M179 2H224L323 126V2H368V202H325L224 76V202H179Z' />
          <path d='M394 2H441V202H394Z' />
          <path d='M569 0C507 0 463 43 463 102S506 204 568 204C633 204 675 163 675 100V87H566V124H624C619 149 596 164 569 164C536 164 511 139 511 102S536 40 569 40C593 40 610 52 618 69H670C660 27 621 0 569 0Z' />
          <path d='M696 2H753L812 128L871 2H928V202H883V74L833 183H791L741 74V202H696Z' />
          <path d='M942 202L1027 2H1079L1164 202H1114L1097 160H1007L990 202ZM1022 122H1082L1052 47Z' />
        </g>
      </svg>
    </h1>
  );
}
