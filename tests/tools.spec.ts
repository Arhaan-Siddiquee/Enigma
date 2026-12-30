import { test, expect } from "@playwright/test";
test("workspace projects, guest restriction, mesh, breakpoints, network and simulation", async ({
  page: p,
}) => {
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  const open = () => p.getByTitle("Open Studio tools").click();
  await p.goto("/editor");
  await button("Mobile").click();
  await open();
  await p.getByPlaceholder("Project name").fill("Home");
  await button("New project").click();
  await expect(button("Home ↗")).toBeVisible();
  await button("Assistant").click();
  await expect(p.getByText(/Sign in with a verified account/)).toBeVisible();
  await button("Mesh").click();
  await button("Add point").click();
  await button("Apply mesh").click();
  await open();
  await button("Breakpoints").click();
  await button("Create linked frames").click();
  await expect(p.locator(".layer")).toHaveCount(4);
  await open();
  await button("Network").click();
  for (const [x, y] of [
    [40, 80],
    [130, 120],
    [300, 30],
  ])
    await p.locator(".nets").click({ position: { x, y } });
  await button("Save network").click();
  await expect(p.locator(".layer")).toHaveCount(5);
  await open();
  await button("Physics").click();
  await button("Bake & preview").click();
  await expect(p.getByText(/Vector network · 2500 ms/)).toBeVisible();
});
test("3D material and insertion", async ({ page: p }) => {
  await p.goto("/editor");
  await p.getByTitle("Open Studio tools").click();
  await p.getByRole("button", { name: "3D", exact: true }).click();
  await expect(p.locator(".labs canvas")).toHaveAttribute("width", "900");
  await p.getByLabel("Material", { exact: true }).fill("#00aabb");
  await p.getByText("Insert render").click();
  await expect(p.locator(".layer")).toHaveCount(1);
  await p.getByTitle("Open Studio tools").click();
  await p.getByRole("button", { name: "3D", exact: true }).click();
  await expect(p.getByLabel("Material", { exact: true })).toHaveValue(
    "#00aabb"
  );
  await p.getByText("Update render").click();
});
