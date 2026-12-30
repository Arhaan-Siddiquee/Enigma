import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fileAction } from "../lib/files";
import { blank } from "../studio/model";
import test from "node:test";
import type { NeonQueryFunction } from "@neondatabase/serverless";
test("Private files require accepted grants and enforce role changes on every operation", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec(readFileSync("db/schema.sql", "utf8"));
  const sql = async (parts: TemplateStringsArray, ...values: unknown[]) =>
    (
      await pg.query(
        parts.reduce((q, s, i) => q + (i ? "$" + i : "") + s, ""),
        values
      )
    ).rows;
  const owner = { id: "owner", email: "owner@example.invalid" },
    guest = { id: "guest", email: "guest@example.invalid" },
    other = { id: "other", email: "other@example.invalid" };
  let id: string;
  const call = async (
    user: typeof owner | null,
    action: string,
    params: Record<string, unknown> = {}
  ) =>
    fileAction(sql as unknown as NeonQueryFunction<false, false>, user, {
      action,
      id,
      ...params,
    }) as unknown as Promise<{
      id: string;
      role: string;
      files: { pending: boolean }[];
      peers: unknown[];
    }>;
  const deny = (p: Promise<any>, status = 403) => assert.rejects(p, { status });
  await deny(call(null, "assist", { nodes: [] }), 401);
  for (let i = 0; i < 30; i++) await call(other, "assist", { nodes: [] });
  await deny(call(other, "assist", { nodes: [] }), 429);
  await call(owner, "assist", { nodes: [] });
  const doc = blank("Design");
  id = (await call(owner, "create", { doc })).id;
  await call(owner, "checkpoint", { label: "First" });
  const versions = (await call(owner, "versions")) as unknown as {
    versions: { id: string }[];
  };
  const version = versions.versions[0].id;
  await call(owner, "version", { version });
  await deny(call(null, "version", { version }), 401);
  await deny(call(other, "versions"));
  await deny(call(null, "read"), 401);
  await deny(call(other, "read"));
  await deny(call(other, "link", { enabled: true }));
  await deny(call(other, "members"));
  await deny(call(other, "invite", { email: guest.email, role: "editor" }));
  const save = { doc, revision: 1 };
  await deny(call(other, "save", save));
  await call(owner, "invite", {
    email: guest.email.toUpperCase(),
    role: "viewer",
  });
  await deny(call(guest, "read"));
  await deny(call(other, "accept"));
  assert.equal((await call(guest, "list")).files[0].pending, true);
  await call(guest, "accept");
  assert.equal((await call(guest, "read")).role, "viewer");
  await deny(call(guest, "save", save));
  await deny(call(guest, "members"));
  await deny(call(guest, "version", { version }));
  await deny(call(guest, "checkpoint", { label: "bad" }));
  await call(owner, "invite", { email: guest.email, role: "editor" });
  assert.equal((await call(guest, "read")).role, "editor");
  await call(guest, "save", save);
  await deny(call(owner, "save", save), 409);
  await call(owner, "read", {
    pointer: { x: 1, y: 1, page: "first", message: "Hi", selected: [] },
  });
  assert.equal((await call(guest, "read")).peers.length, 1);
  await call(owner, "link", { enabled: true });
  assert.equal((await call(null, "read")).role, "viewer");
  assert.equal((await call(null, "read")).peers.length, 0);
  await deny(call(other, "save", { doc, revision: 2 }));
  await call(owner, "remove", { email: guest.email });
  await deny(call(guest, "save", { doc, revision: 2 }));
  await call(owner, "link", { enabled: false });
  await deny(call(null, "read"), 401);
  await deny(call(guest, "read"));
  await call(owner, "invite", { email: guest.email, role: "editor" });
  await call(guest, "decline");
  await deny(call(guest, "accept"));
  await call(owner, "invite", { email: other.email, role: "editor" });
  await pg.exec("update enigma.members set invited_at=now()-interval '8 days'");
  await deny(call(other, "accept"));
});
