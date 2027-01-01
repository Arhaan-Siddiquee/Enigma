import tailwind from "tailwindcss";
import postcss from "postcss";
import { readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { copyFile, rm } from "node:fs/promises";
const outdir = "build/windows/web";
await rm(outdir, { recursive: true, force: true });
await build({
  format: "esm",
  entryPoints: {
    index: "desktop/index.tsx",
    "trace.worker": "studio/trace.worker.ts",
  },
  outdir,
  minify: true,
  bundle: true,
  platform: "browser",
  target: "chrome110",
  publicPath: "/desktop",
  loader: { ".woff2": "file" },
  legalComments: "linked",
  define: { "process.env": "{}", "process.env.NODE_ENV": '"production"' },
});
await copyFile("desktop/index.html", outdir + "/index.html");
await copyFile("app/icon.svg", outdir + "/icon.svg");
await copyFile(
  "node_modules/@fontsource-variable/work-sans/LICENSE",
  outdir + "/work-sans-license.txt"
);
const base = await postcss([
  tailwind({ content: ["./desktop/index.html"] }),
]).process("@tailwind base;", { from: undefined });
await writeFile(
  outdir + "/index.css",
  base.css + (await readFile(outdir + "/index.css", "utf8"))
);
const main = await readFile(outdir + "/index.js", "utf8");
if (!main.includes("./trace.worker.ts")) throw Error("Missing tracing worker");
await writeFile(
  outdir + "/index.js",
  main.replaceAll("./trace.worker.ts", "./trace.worker.js")
);
