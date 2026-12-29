"use client";
import dynamic from "next/dynamic";
import Loader from "@/components/Loader";
import "./editor.css";
import "@/studio/studio.css";
const Studio = dynamic(() => import("@/studio/Studio"), {
  ssr: false,
  loading: () => <Loader />,
});
export default function Editor() {
  return <Studio />;
}
