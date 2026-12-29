"use client";
import dynamic from "next/dynamic";
import Loader from "@/components/Loader";
import "@liveblocks/react-comments/styles.css";
import "./editor.css";
import "@/studio/studio.css";

const Workspace = dynamic(() => import("./Workspace"), {
  ssr: false,
  loading: () => <Loader />,
});
const Studio = dynamic(() => import("@/studio/Studio"), {
  ssr: false,
  loading: () => <Loader />,
});
const Editor = dynamic(
  () =>
    Promise.resolve(function Route() {
      if (
        new URLSearchParams(location.search).has("classic") &&
        process.env.NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY
      )
        return (
          <div className='editor-shell'>
            <Workspace />
          </div>
        );
      return <Studio />;
    }),
  { ssr: false, loading: () => <Loader /> }
);
export default function EditorPage() {
  return <Editor />;
}
