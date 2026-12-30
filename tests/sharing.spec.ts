import { test, expect, Page } from "@playwright/test";
import { PGlite } from "@electric-sql/pglite";
import type { NeonQueryFunction } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";
import { fileAction, FileError } from "../lib/files";

test("owner invites an editor, downgrades them, revokes and toggles public viewing", async ({
  browser,
}) => {
  const db = new PGlite();
  await db.exec(readFileSync("db/schema.sql", "utf8"));
  const sql = async (parts: TemplateStringsArray, ...values: unknown[]) =>
    (
      await db.query(
        parts.reduce((q, s, i) => q + (i ? "$" + i : "") + s, ""),
        values
      )
    ).rows;
  const pages: Page[] = [];
  let disconnected = false;
  // Supply isolated identities at the browser boundary, and run the production SQL against Postgres in memory.
  async function client(name: string) {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    pages.push(p);
    const user = name
      ? {
          name,
          id: name,
          email: name + "@example.invalid",
          emailVerified: true,
        }
      : null;
    await p.route("**/api/auth/get-session**", (route) =>
      route.fulfill({
        json: user
          ? {
              user,
              session: {
                id: name,
                userId: name,
                expiresAt: new Date(Date.now() + 600000).toISOString(),
              },
            }
          : null,
      })
    );
    await p.route("**/api/files", async (route) => {
      try {
        if (disconnected && name === "guest")
          return await route.abort("internetdisconnected");
        const json = await fileAction(
          sql as unknown as NeonQueryFunction<false, false>,
          user,
          route.request().postDataJSON()
        );
        await route.fulfill({ json });
      } catch (err) {
        if (!(err instanceof FileError)) throw err;
        await route.fulfill({
          status: err.status,
          json: { error: err.message },
        });
      }
    });
    return p;
  }
  try {
    const owner = await client("owner"),
      guest = await client("guest"),
      visitor = await client("");
    await owner.goto("/editor");
    await owner.getByRole("button", { name: "Mobile", exact: true }).click();
    await owner.getByTitle("Share", { exact: true }).click();
    await owner.getByText("Create private copy", { exact: true }).click();
    const privacy = owner.getByLabel("General access");
    await expect(privacy).toHaveValue("private");
    const link = owner.url().split("&share")[0];
    await visitor.goto(link);
    await expect(visitor.getByText("Access required")).toBeVisible();
    await expect(visitor.locator(".board")).toHaveCount(0);
    await owner.getByLabel("Invite email").fill("guest@example.invalid");
    await owner.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(owner.getByText("Pending", { exact: true })).toBeVisible();
    await guest.goto(link);
    await guest.getByRole("button", { name: "Accept", exact: true }).click();
    await expect(guest.locator(".layer")).toHaveCount(1);
    await guest.getByTitle("Open Studio tools").click();
    await guest.getByRole("button", { name: "Assistant", exact: true }).click();
    await guest.getByText("Analyze layout").click();
    await expect(guest.getByText(/29 actions left/)).toBeVisible();
    await guest.keyboard.press("Escape");
    await guest.getByTitle("History", { exact: true }).click();
    guest.once("dialog", (d) => d.accept("Baseline"));
    await guest.getByText("Save cloud version").click();
    await expect(guest.getByText(/Baseline/)).toBeVisible();
    await guest.keyboard.press("Escape");
    disconnected = true;
    await guest.keyboard.press("r");
    await guest.mouse.click(640, 345);
    await expect(guest.locator(".layer")).toHaveCount(2);
    await expect(guest.locator(".status")).toContainText("Offline");
    await expect(owner.locator(".layer")).toHaveCount(1);
    disconnected = false;
    await guest.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(owner.locator(".layer")).toHaveCount(2);
    await guest.getByTitle("History", { exact: true }).click();
    await guest.getByText(/Baseline/).click();
    await expect(guest.locator(".comparison svg")).toHaveCount(2);
    await guest.keyboard.press("Escape");
    await owner
      .getByLabel("Role for guest@example.invalid")
      .selectOption("viewer");
    await expect(guest.locator(".viewer")).toBeVisible();
    await expect(guest.locator(".toolbar")).toHaveCount(0);
    await owner.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(guest.getByText("Access required")).toBeVisible();
    await privacy.selectOption("public");
    await expect(privacy).toHaveValue("public");
    await visitor.reload();
    await expect(visitor.locator(".viewer")).toBeVisible();
    await privacy.selectOption("private");
    await expect(visitor.getByText("Access required")).toBeVisible();
  } finally {
    await Promise.all(pages.map((p) => p.close()));
    await db.close();
  }
});
