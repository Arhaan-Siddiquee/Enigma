import { expect, test } from "@playwright/test";

test("short tour highlights controls, remembers dismissal and replays from help", async ({
  page,
}) => {
  await page.goto("/editor");
  const tour = page.getByRole("region", { name: "Quick tour" });
  const click = (name: string) =>
    tour.getByRole("button", { name, exact: true }).click();
  await expect(tour).toContainText("Draw a screen");
  await expect(page.locator(".tourTarget")).toHaveAttribute(
    "title",
    "Frame · F"
  );
  await click("Next");
  await expect(page.locator(".tourTarget")).toHaveAttribute(
    "title",
    "Open Studio tools"
  );
  await click("Back");
  await click("Next");
  await click("Next");
  await expect(page.locator(".tourTarget")).toHaveAttribute("title", "Present");
  await click("Done");
  await expect(tour).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".status")).toHaveText("On device");
  await expect(tour).toHaveCount(0);
  await page.getByTitle("Keyboard shortcuts").click();
  await page.getByText("Replay quick tour").click();
  await click("Skip");
  await expect(tour).toHaveCount(0);
});
test("walkthrough can be dismissed while drawing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/editor");
  const tour = page.getByRole("region", { name: "Quick tour" });
  await expect(tour).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("r");
  await expect(tour).toHaveCount(0);
  await page.mouse.click(195, 350);
  await page.getByTitle("Layers panel").click();
  await expect(page.locator(".layer")).toHaveCount(1);
});
