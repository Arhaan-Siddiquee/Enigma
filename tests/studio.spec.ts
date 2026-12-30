import { expect, test, Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function draw(
  p: Page,
  key: string,
  x: number,
  y: number,
  x2: number,
  y2: number
) {
  await p.keyboard.press(key);
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x2, y2, { steps: 6 });
  await p.mouse.up();
}
async function field(p: Page, name: string, text: string) {
  const f = p.getByLabel(name, { exact: true }).first();
  await f.fill(text);
  await f.press("Enter");
}
async function ready(p: Page) {
  await p.goto("/editor");
  await expect(p.locator(".status")).toHaveText("On device");
}
test("landing and six desktop sizes", async ({ page: p }) => {
  const errors: string[] = [];
  p.on("pageerror", (err) => errors.push(err.message));
  await p.goto("/");
  await expect(p.getByText("Start designing").first()).toBeVisible();
  await ready(p);
  for (const [width, height] of [
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [1920, 1080],
    [1920, 1200],
    [2560, 1440],
  ]) {
    await p.setViewportSize({ width, height });
    const board = await p.locator(".board").boundingBox();
    expect(board?.width).toBe(width - 530);
    expect(board?.height).toBe(height - 49);
    await expect(p.locator(".toolbar")).toBeInViewport();
  }
  expect(errors).toEqual([]);
});
test("create a document, edit a frame, text, icon and linked instances, export and restore", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (err) => errors.push(err.message));
  await ready(p);
  await p.getByTitle("Documents and settings").click();
  await button(p, "New local file").click();
  await p.waitForURL("**/editor?doc=local-*");
  await button(p, "Mobile").click();
  await field(p, "Fill", "#edeaff");
  await expect(
    p.locator('.board [data-name="Mobile"] > g > g').first()
  ).toHaveAttribute("fill", "#edeaff");
  await draw(p, "r", 545, 125, 853, 180);
  await expect(p.locator(".layer")).toHaveCount(2);
  await p.keyboard.press("t");
  await p.mouse.click(580, 140);
  await p.locator(".inline-text").fill("Enigma");
  await p.locator(".inline-text").press("Enter");
  await expect(
    p.locator(".board text").filter({ hasText: "Enigma" })
  ).toBeVisible();
  await button(p, "Assets").first().click();
  await p.locator(".leftbar").getByTitle("Home", { exact: true }).click();
  await button(p, "Layers").click();
  await draw(p, "r", 565, 320, 690, 360);
  await field(p, "Radius", "12");
  await p.keyboard.press("Control+Alt+k");
  await button(p, "Create instance").click();
  const instances = p.locator('.board [data-name="Rect instance"]');
  await expect(instances).toHaveCount(1);
  await p.mouse.click(600, 340);
  await button(p, "Create instance").click();
  await expect(instances).toHaveCount(2);
  await p.mouse.click(600, 340);
  await field(p, "Fill", "#008877");
  await expect(instances.locator('> g > g[fill="#008877"]')).toHaveCount(2);
  await p
    .locator(".layer")
    .filter({ hasText: "Rect instance" })
    .first()
    .getByText("Rect instance")
    .click();
  await field(p, "Fill", "#ff5544");
  await expect(instances.locator('> g > g[fill="#ff5544"]')).toHaveCount(1);
  await p.keyboard.press("Control+z");
  await expect(instances.locator('> g > g[fill="#008877"]')).toHaveCount(2);
  await p.keyboard.press("Control+Shift+z");
  await expect(instances.locator('> g > g[fill="#ff5544"]')).toHaveCount(1);
  await p.getByTitle("History", { exact: true }).click();
  p.once("dialog", (d) => d.accept("First milestone"));
  await button(p, "Save checkpoint").click();
  await p.keyboard.press("Escape");
  await p.keyboard.press("Delete");
  await expect(instances).toHaveCount(1);
  await p.getByTitle("History", { exact: true }).click();
  await p.getByText("First milestone").click();
  p.once("dialog", (d) => d.accept());
  await button(p, "Restore version").click();
  await expect(instances).toHaveCount(2);
  await expect(p.locator(".status")).toHaveText("On device");
  await p.reload();
  await expect(instances).toHaveCount(2);
  await p.locator(".layer").getByText("Mobile", { exact: true }).click();
  for (const [format, signature] of [
    ["svg", "3c737667"],
    ["png", "89504e47"],
    ["jpg", "ffd8"],
    ["webp", "52494646"],
    ["pdf", "25504446"],
    ["enigma", "7b"],
  ]) {
    await p.getByTitle("Export", { exact: true }).click();
    await p.getByLabel("Format", { exact: true }).selectOption(format);
    const wait = p.waitForEvent("download", { timeout: 8000 });
    await button(p, "Download").click();
    const file = await wait;
    const bytes = await readFile(await file.path());
    expect(bytes.toString("hex").startsWith(signature)).toBeTruthy();
    if (format === "svg") expect(bytes.toString()).toContain("Enigma");
    if (format === "png") {
      expect(bytes.readUInt32BE(16)).toBe(390);
      expect(bytes.readUInt32BE(20)).toBe(844);
    }
  }
  expect(errors).toEqual([]);
});
test("two frames, nested auto layout and navigation", async ({ page: p }) => {
  await ready(p);
  await draw(p, "f", 330, 145, 650, 580);
  await draw(p, "r", 370, 220, 500, 280);
  await p.keyboard.press("Shift+a");
  await expect(p.locator(".layer")).toHaveCount(3);
  await expect(p.getByLabel("Direction", { exact: true })).toHaveValue(
    "horizontal"
  );
  await draw(p, "f", 735, 145, 1055, 580);
  await field(p, "Fill", "#ab1234");
  await p.mouse.click(380, 170);
  await button(p, "Prototype").click();
  await p.getByLabel("Destination").selectOption({ index: 3 });
  await p.getByLabel("Transition").selectOption("fade");
  await p.getByTitle("Present", { exact: true }).click();
  await p
    .locator(".show svg")
    .first()
    .click({ position: { x: 30, y: 30 } });
  await expect(p.locator('.show g[fill="#ab1234"]')).toHaveCount(1);
  await button(p, "Restart").click();
  await expect(p.locator('.show g[fill="#ab1234"]')).toHaveCount(0);
  await p.setViewportSize({ width: 390, height: 844 });
  await expect(p.locator(".show svg").first()).toBeInViewport();
});
test("vector union is editable; pages and guides persist", async ({
  page: p,
}) => {
  await ready(p);
  await draw(p, "r", 420, 180, 600, 360);
  await draw(p, "o", 500, 230, 680, 410);
  await p.keyboard.press("Control+a");
  await button(p, "unite").click();
  await expect(p.locator(".layer")).toHaveCount(1);
  await expect(p.getByLabel("Path data")).toBeVisible();
  await p.getByTitle("Duplicate page").click();
  await expect(
    p
      .locator(".leftbar")
      .getByRole("button", { name: "Page 1 copy", exact: true })
  ).toBeVisible();
  await button(p, "Rulers").click();
  await p.mouse.move(590, 57);
  await p.mouse.down();
  await p.mouse.move(600, 210, { steps: 3 });
  await p.mouse.up();
  await expect(p.locator(".status")).toHaveText("On device");
  await p.reload();
  await p
    .locator(".leftbar")
    .getByRole("button", { name: "Page 1 copy", exact: true })
    .click();
  await expect(p.locator('[data-index="0"]')).toHaveCount(1);
});
test("build an overlap region and swap named component variants", async ({
  page: p,
}) => {
  await ready(p);
  await draw(p, "r", 400, 180, 600, 380);
  await draw(p, "o", 500, 250, 700, 450);
  await p.keyboard.press("Control+a");
  await button(p, "Build regions").click();
  await expect(p.getByRole("button", { name: /^Region \d$/ })).toHaveCount(3);
  await button(p, "Keep selected regions").click();
  await expect(p.locator('.board [data-name="Built path"]')).toHaveCount(1);
  await p.keyboard.press("Control+z");
  await p.mouse.click(440, 220);
  await p.keyboard.press("Control+Alt+k");
  await field(p, "Component set", "Control");
  await field(p, "Variant", "primary");
  await p.keyboard.press("Control+d");
  await field(p, "Variant", "hover");
  await field(p, "Fill", "#355588");
  await button(p, "Create instance").click();
  await expect(p.getByLabel("Fill", { exact: true }).first()).toHaveValue(
    "#355588"
  );
  await p
    .getByRole("combobox", { name: "Variant", exact: true })
    .selectOption({ label: "primary" });
  await expect(p.getByLabel("Fill", { exact: true }).first()).toHaveValue(
    "#998cff"
  );
});
test("record WebM motion from two keyframes", async ({ page: p }) => {
  await ready(p);
  await draw(p, "f", 330, 145, 650, 580);
  await draw(p, "r", 370, 220, 500, 280);
  await button(p, "Motion timeline").click();
  await button(p, "Add keyframe").click();
  await p.keyboard.press("Escape");
  await expect(p.getByRole("dialog", { name: "Motion" })).toHaveCount(0);
  await field(p, "X", "155");
  await button(p, "Motion timeline").click();
  await field(p, "Duration ms", "800");
  await field(p, "Time ms", "800");
  await button(p, "Add keyframe").click();
  const wait = p.waitForEvent("download", { timeout: 10000 });
  await button(p, "Export WebM").click();
  const bytes = await readFile(await (await wait).path());
  expect(bytes.length).toBeGreaterThan(500);
  expect(bytes.subarray(0, 4).toString("hex")).toEqual("1a45dfa3");
  const decoded = await p.evaluate(async (base64) => {
    const video = document.createElement("video");
    video.src = "data:video/webm;base64," + base64;
    video.muted = true;
    await video.play();
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d")!;
    const sample = () => {
      ctx.drawImage(video, 0, 0);
      return ctx.getImageData(60, 95, 1, 1).data[0];
    };
    const first = sample();
    await new Promise<void>((resolve, reject) => {
      video.onended = () => resolve();
      video.onerror = () => reject(Error("Decode failed"));
    });
    return [first, sample()];
  }, bytes.toString("base64"));
  expect(decoded[1] - decoded[0]).toBeGreaterThan(50);
});
test("keep both shapes when another tab saves during a drag", async ({
  page: p,
  context,
}) => {
  const second = await context.newPage();
  await ready(p);
  await ready(second);
  await p.keyboard.press("r");
  await p.mouse.move(410, 230);
  await p.mouse.down();
  await p.mouse.move(540, 360, { steps: 4 });
  await draw(second, "o", 690, 225, 805, 330);
  await expect(p.locator('.board [data-name="Ellipse"]')).toHaveCount(1);
  await p.mouse.up();
  for (const tab of [p, second]) {
    await expect(tab.locator(".layer")).toHaveCount(2);
    await expect(tab.locator('.board [data-name="Rect"]')).toHaveCount(1);
  }
  await p.keyboard.press("Control+z");
  await expect(second.locator(".layer")).toHaveCount(1);
  await expect(second.locator('.board [data-name="Ellipse"]')).toHaveCount(1);
  await p.keyboard.press("Control+Shift+z");
  await expect(second.locator(".layer")).toHaveCount(2);
  await second.reload();
  await expect(second.locator(".layer")).toHaveCount(2);
});
test("tour works on a narrow screen with reduced motion", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("/#studio");
  for (const [name, label] of [
    ["Responsive layouts", "Frame width"],
    ["Motion & prototypes", "Playhead"],
    ["Private reviews", "Viewing angle"],
    ["Layers & paths", "Layer separation"],
  ]) {
    await p.getByRole("button", { name: new RegExp(name) }).click();
    const slider = p.getByRole("slider", { name: new RegExp(label) });
    await slider.focus();
    await slider.press("End");
    await expect(slider).toHaveValue("100");
  }
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(390);
});

test("landing sculpture follows scroll, chapter controls and manual rotation", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("/");
  const canvas = p.locator("#overview canvas");
  const snapshot = () =>
    canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  await expect(p.getByRole("heading", { name: /Design in/ })).toBeVisible();
  const first = await snapshot();
  await p.getByRole("button", { name: /02 Helix/i }).click();
  await expect(p.getByRole("heading", { name: /Build in/ })).toBeVisible();
  await expect.poll(async () => (await snapshot()) !== first).toBe(true);
  await p.getByRole("button", { name: /03 Bloom/i }).click();
  await expect(p.getByRole("heading", { name: /Share on/ })).toBeVisible();
  const box = (await canvas.boundingBox())!;
  const before = await snapshot();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width / 2 + 100, box.y + box.height / 2, {
    steps: 4,
  });
  await p.mouse.up();
  await expect.poll(async () => (await snapshot()) !== before).toBe(true);
  await p.getByRole("link", { name: "Overview" }).click();
  await expect(p.getByRole("heading", { name: /Design in/ })).toBeVisible();
});
