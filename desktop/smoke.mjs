import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const profile = await mkdtemp(join(tmpdir(), "enigma-test-"));
const origin = "https://test-enigma-nine.vercel.app";
let ctx;
const failures = [];
async function launch() {
  ctx = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox"],
    viewport: { width: 1440, height: 900 },
  });
  await ctx.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (
      u.origin === origin &&
      (u.pathname === "/editor" || /^\/desktop\/[\w.-]+$/.test(u.pathname))
    ) {
      const file =
        u.pathname === "/editor" ? "index.html" : u.pathname.slice(9);
      return route.fulfill({
        path: join(process.env.ENIGMA_WEB || "build/windows/web", file),
        headers: {
          "Content-Security-Policy":
            "script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; object-src 'none'; frame-src 'none'; base-uri 'none'",
        },
      });
    }
    return route.abort("internetdisconnected");
  });
  const p = ctx.pages()[0];
  p.on("pageerror", (e) => {
    console.error(e.message);
    failures.push(e.message);
  });
  p.setDefaultTimeout(10000);
  await p.addInitScript(() => {
    window.chrome ??= {};
    window.chrome.webview = new EventTarget();
  });
  await p.goto(origin + "/editor");
  await p.getByText("On device", { exact: true }).waitFor();
  return p;
}
try {
  let p = await launch();
  const tour = p.getByRole("region", { name: "Quick tour" });
  await tour.getByText("Draw a screen").waitFor();
  await tour.getByText("Next").click();
  await tour.getByText("Add motion").waitFor();
  await tour.getByText("Next").click();
  await tour.getByText("Done").click();
  await p.keyboard.press("r");
  await p.mouse.click(740, 370);
  await p.locator(".layer").first().waitFor();
  const saved = p.waitForEvent("download");
  await p.keyboard.press("Control+s");
  const file = await saved;
  assert.match(file.suggestedFilename(), /\.enigma$/);
  const raw = await readFile(await file.path(), "utf8");
  assert.equal(JSON.parse(raw).nodes.length, 1);
  await ctx.close();
  p = await launch();
  assert.equal(await p.getByRole("region", { name: "Quick tour" }).count(), 0);
  await p.locator(".layer").first().waitFor();
  await p.evaluate(
    (data) =>
      window.chrome.webview.dispatchEvent(
        new MessageEvent("message", { data })
      ),
    raw
  );
  await p.waitForURL(/doc=local-/);
  await p.locator(".layer").first().waitFor();
  await p.getByTitle("Account and invitations").click();
  await p.getByLabel("Email", { exact: true }).waitFor();
  assert.equal(await p.getByText("Continue with Google").count(), 0);
  await p.keyboard.press("Escape");
  await p.getByTitle("Open Studio tools").click();
  await p.getByText("Materials", { exact: true }).click();
  await p
    .getByText("Glass preset")
    .waitFor({ timeout: 2500 })
    .catch(async () => {
      await p.getByText(/Select a layer/).waitFor();
    });
  assert.deepEqual(failures, []);
  console.log(
    "Offline create, save, restart, native document import and Studio tools passed"
  );
} finally {
  await ctx?.close();
  await rm(profile, { recursive: true, force: true });
}
