import { neon } from "@neondatabase/serverless";
import { configuredAuth } from "@/lib/auth";
import { fileAction, FileError } from "@/lib/files";
const reply = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
export async function POST(req: Request) {
  if (
    req.headers.get("origin") !== new URL(req.url).origin ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return reply({ error: "Same-origin JSON requests only." }, 403);
  const db = process.env.DATABASE_URL,
    auth = configuredAuth();
  if (!db || !auth)
    return reply(
      { error: "Cloud access is not configured on this host." },
      503
    );
  try {
    if (Number(req.headers.get("content-length")) > 3300000)
      return reply({ error: "Request too large" }, 413);
    const raw = await req.text();
    if (Buffer.byteLength(raw) > 3300000)
      return reply({ error: "Request too large" }, 413);
    const data = JSON.parse(raw);
    const session = req.headers.get("cookie")
      ? (await auth.getSession()).data
      : null;
    const user = session?.user;
    return reply(
      await fileAction(
        neon(db),
        user?.emailVerified ? { id: user.id, email: user.email } : null,
        data
      )
    );
  } catch (err) {
    if (err instanceof FileError)
      return reply({ error: err.message }, err.status);
    if (err instanceof SyntaxError)
      return reply({ error: "Malformed JSON." }, 400);
    return reply({ error: "Unable to reach cloud storage. Try again." }, 503);
  }
}
