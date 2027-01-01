import { createRoot } from "react-dom/client";
import Studio from "../studio/Studio";
import { parse } from "../studio/model";
import { newLocal } from "../studio/storage";
import "@fontsource-variable/work-sans";
import "./reset.css";
import "../studio/studio.css";

const host = (window as Window & { chrome?: { webview?: EventTarget } }).chrome
  ?.webview;
host?.addEventListener("message", async (event) => {
  try {
    const doc = parse(JSON.parse((event as MessageEvent).data));
    await newLocal(doc);
  } catch {
    alert(
      "Unable to import this file. Check that it is an Enigma document and you have space available."
    );
  }
});
createRoot(document.getElementById("root")!).render(<Studio />);
window.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key.toLowerCase() === "l") openLink(event);
});
window.addEventListener("enigma-open-link", openLink);
function openLink(event: Event) {
  event.preventDefault();
  const link = prompt("Open a shared Enigma link");
  if (!link) return;
  try {
    const url = new URL(link);
    if (
      url.origin === location.origin &&
      url.pathname === "/editor" &&
      /^cloud-[0-9a-f-]{36}$/i.test(url.searchParams.get("doc") || "")
    ) {
      const query = new URLSearchParams();
      for (const key of ["doc", "page", "play", "share"]) {
        const value = url.searchParams.get(key);
        if (value) query.set(key, value);
      }
      location.assign("/editor?" + query);
      return;
    }
  } catch {}
  alert("Paste a shared Enigma file URL.");
}
