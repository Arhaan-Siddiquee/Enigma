"use client";

import dynamic from "next/dynamic";
import Link from "next/link";

import Loader from "@/components/Loader";
import "@liveblocks/react-comments/styles.css";
import "./editor.css";

// Fabric needs a browser canvas. Load the room and its editor together, on demand.
const Workspace = dynamic(() => import("./Workspace"), {
  ssr: false,
  loading: () => <Loader />,
});

export default function EditorPage() {
  if (!process.env.NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY) {
    return (
      <main className='editor-shell flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center text-white'>
        <h1 className='text-2xl font-semibold'>
          This editor needs a Liveblocks key
        </h1>
        <p>
          Set NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY and rebuild to open the shared
          canvas.
        </p>
        <Link className='underline' href='/'>
          Back to Enigma
        </Link>
      </main>
    );
  }

  return (
    <div className='editor-shell'>
      <Workspace />
    </div>
  );
}
