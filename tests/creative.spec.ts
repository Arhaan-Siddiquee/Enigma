import { test, expect, Page } from "@playwright/test";
import { blank, make } from "../studio/model";
async function open(p: Page) {
  const d = blank();
  const frame = make("frame", "first", 0, 0, { w: 390, h: 640, start: true });
  const last = make("frame", "first", 500, 0, { w: 390, h: 640 });
  d.nodes.push(
    last,
    make("text", "first", 20, 20, { parent: last.id, text: "Finished" }),
    make("rect", "first", 20, 350, {
      parent: frame.id,
      name: "Submit",
      action: "go",
      target: last.id,
      rule: { variable: "", equals: "", otherwise: "", write: "", value: "" },
    }),
    frame,
    make("rect", "first", 20, 20, {
      parent: frame.id,
      w: 200,
      h: 40,
      field: {
        type: "text",
        hint: "Sample",
        variable: "answer",
        options: "",
        required: true,
      },
    }),
    make("text", "first", 20, 75, {
      parent: frame.id,
      text: "{{answer}}",
      name: "Response",
    }),
    make("text", "first", 20, 110, {
      parent: frame.id,
      text: "Waiting",
      name: "Data",
      feed: { url: "https://example.invalid/sample", path: "result.name" },
    }),
    make("rect", "first", 20, 175, {
      parent: frame.id,
      name: "Advance",
      rule: {
        variable: "answer",
        equals: "Yes",
        otherwise: "",
        write: "answer",
        value: "Done",
      },
    })
  );
  await p.goto("/editor");
  await p.getByText("On device", { exact: true }).waitFor();
  await p.evaluate(
    async (doc) =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.open("enigma-studio");
        r.onerror = reject;
        r.onsuccess = () => {
          const tx = r.result.transaction("documents", "readwrite");
          tx.objectStore("documents").put(doc, "local-creative");
          tx.oncomplete = () => resolve();
        };
      }),
    d
  );
  await p.goto("/editor?doc=local-creative");
  await expect(p.locator(".layer")).toHaveCount(8);
}
test("preview inputs, conditions, opt-in JSON, device settings and consent", async ({
  page: p,
}) => {
  let hits = 0;
  await p.route("https://example.invalid/sample", (route) => {
    hits++;
    return route.fulfill({
      json: { result: { name: "Enigma data" } },
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await open(p);
  await p.getByTitle("Present", { exact: true }).click();
  const show = p.locator(".show");
  const submit = show.getByRole("button", { name: "Submit" });
  await submit.press("Enter");
  await expect(show.locator(".liveInput:invalid")).toHaveCount(1);
  await show.getByPlaceholder("Sample").fill("No");
  await show.getByRole("button", { name: "Advance" }).press("Enter");
  await expect(show.getByPlaceholder("Sample")).toHaveValue("No");
  await show.getByPlaceholder("Sample").fill("Yes");
  await expect(show.locator("text").filter({ hasText: "Yes" })).toHaveCount(1);
  await show.getByRole("button", { name: "Advance" }).press("Enter");
  await expect(show.getByPlaceholder("Sample")).toHaveValue("Done");
  await show.getByText("Simulation").click();
  await show.getByLabel("Device").selectOption("Phone");
  await show.getByLabel("Vision").selectOption("Monochrome");
  expect(hits).toBe(0);
  p.once("dialog", (d) => d.accept());
  await show.getByText(/Fetch Data/).click();
  await expect(show.getByText("Enigma data")).toBeVisible();
  await show.getByLabel("Task", { exact: true }).fill("Find the form");
  p.once("dialog", (d) => d.accept());
  await show.getByText("Start task").click();
  await show.getByText(/Finish task/).click();
  await expect(show.getByText(/Export session JSON/)).toBeVisible();
  await submit.press("Enter");
  await expect(show.getByText("Finished", { exact: true })).toBeVisible();
});
test("creative UI applies materials, particle emitter and live nodes", async ({
  page: p,
}) => {
  await p.goto("/editor");
  await p.getByRole("button", { name: "Mobile", exact: true }).click();
  await p.getByTitle("Open Studio tools").click();
  const lab = p.locator(".labs");
  await lab.getByText("Materials", { exact: true }).click();
  await lab.getByText("Glass preset").click();
  await lab.getByLabel("Texture", { exact: true }).selectOption("fabric");
  await lab.getByText("+ contrast").click();
  await lab.getByText("Motion nodes").click();
  await lab.getByText("Connect nodes").click();
  await lab.getByLabel("Source").selectOption("pointer X");
  await lab.getByText("Particles", { exact: true }).click();
  await lab.getByText("Add emitter").click();
  await lab.getByText("Run presentation").click();
  await expect(p.locator(".show circle")).toHaveCount(60);
  await p.getByText("Pause animation").click();
  await p.getByText("Exit", { exact: true }).click();
  await p.getByTitle("Open Studio tools").click();
  await lab.getByText("Shader", { exact: true }).click();
  await lab.getByText("Insert shader frame").click();
  await expect(p.locator(".layer")).toHaveCount(2);
});
