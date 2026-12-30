import { sample, analyze } from "./assist";
import { z } from "zod";
import { parse } from "../studio/model";
import type { NeonQueryFunction } from "@neondatabase/serverless";

type Identity = { id: string; email: string };
const file = z.object({ id: z.uuid() });
const member = file.extend({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
});
const revision = z.number().int().nonnegative().max(2147483647);
const request = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }),
  z.object({ action: z.literal("assist"), nodes: z.array(sample).max(300) }),
  file.extend({
    action: z.literal("checkpoint"),
    label: z.string().trim().min(1).max(100),
  }),
  file.extend({ action: z.literal("versions") }),
  file.extend({ action: z.literal("version"), version: z.uuid() }),
  z.object({ action: z.literal("create"), doc: z.unknown() }),
  file.extend({
    action: z.literal("read"),
    revision: revision.optional(),
    pointer: z
      .object({
        x: z.number().finite(),
        y: z.number().finite(),
        page: z.string().max(90),
        selected: z.array(z.string().max(90)).max(100),
        message: z.string().max(200),
      })
      .optional(),
  }),
  file.extend({ action: z.literal("save"), revision, doc: z.unknown() }),
  file.extend({ action: z.literal("members") }),
  file.extend({ action: z.literal("link"), enabled: z.boolean() }),
  file.extend({ action: z.literal("accept") }),
  file.extend({ action: z.literal("decline") }),
  member.extend({
    action: z.literal("invite"),
    role: z.enum(["viewer", "editor"]),
  }),
  member.extend({ action: z.literal("remove") }),
]);
export class FileError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}
function documentBody(value: unknown) {
  try {
    const result = JSON.stringify(parse(value));
    if (Buffer.byteLength(result) > 3000000)
      throw new FileError(
        413,
        "Cloud files are limited to 3 MB. Reduce image sizes or save locally."
      );
    return result;
  } catch (err) {
    if (err instanceof FileError) throw err;
    throw new FileError(400, "Invalid document");
  }
}
export async function fileAction(
  sql: NeonQueryFunction<false, false>,
  user: Identity | null,
  input: unknown
) {
  const check = request.safeParse(input);
  if (!check.success) throw new FileError(400, "Invalid request");
  const a = check.data;
  const who = user?.id ?? null,
    email = user?.email.toLowerCase() ?? null;
  const denied = new FileError(403, "Only the file owner can manage access.");
  if (a.action !== "read" && !user)
    throw new FileError(401, "Sign in with a verified email.");
  if (a.action === "assist") {
    const rows =
      await sql`insert into enigma.assist_usage as u(account,day,calls) values(${who},current_date,1)
 on conflict(account) do update set day=current_date,calls=case when u.day=current_date then u.calls+1 else 1 end
 where u.day<>current_date or u.calls<30 returning calls`;
    if (!rows.length)
      throw new FileError(429, "Daily limit reached. Try tomorrow.");
    return { ...analyze(a.nodes), remaining: 30 - rows[0].calls };
  }
  if (a.action === "list") {
    const files = await sql`select f.id, f.body->>'name' as name,
    case when f.owner_id=${who} then 'owner' else m.role end as role,
    (f.owner_id<>${who} and m.user_id is null) as pending
    from enigma.files f left join enigma.members m on m.file_id=f.id and
    (m.user_id=${who} or (m.email=${email} and m.user_id is null and m.invited_at>now()-interval '7 days'))
    where f.owner_id=${who} or m.file_id is not null order by f.updated_at desc limit 250`;
    return { files, email };
  }
  if (a.action === "create") {
    const [created] =
      await sql`insert into enigma.files(owner_id,body) select ${who},${documentBody(a.doc)}::jsonb
    where (select count(*) from enigma.files where owner_id=${who}) < 100 returning id`;
    if (!created) throw new FileError(429, "Account file limit reached.");
    return { id: created.id };
  }
  const id = a.id;
  if (
    a.action === "version" ||
    a.action === "versions" ||
    a.action === "checkpoint"
  ) {
    const [allowed] =
      await sql`select id from enigma.files f where id=${id} and (owner_id=${who} or exists(select 1 from enigma.members m where m.file_id=f.id and m.user_id=${who} and role='editor'))`;
    if (!allowed) throw new FileError(403, "Editing access is required.");
    if (a.action === "version") {
      const [item] =
        await sql`select body as doc from enigma.checkpoints where file_id=${id} and id=${a.version}`;
      if (!item) throw new FileError(404, "Checkpoint expired.");
      return item;
    }
    if (a.action === "checkpoint") {
      await sql`insert into enigma.checkpoints(file_id,label,body) select id,${a.label},body from enigma.files where id=${id}`;
      await sql`delete from enigma.checkpoints where id in (select id from enigma.checkpoints where file_id=${id} order by created desc offset 10)`;
    }
    return {
      versions:
        await sql`select id,label,created from enigma.checkpoints where file_id=${id} order by created desc`,
    };
  }
  if (a.action === "read") {
    const [row] =
      await sql`select case when f.owner_id=${who} then 'owner' else coalesce(m.role,'viewer') end as role,
   f.revision, case when f.revision<>${a.revision ?? 0} then f.body end as doc,
   case when f.owner_id=${who} or m.user_id is not null then
   (select jsonb_agg(p.pointer) from enigma.presence p where p.file_id=f.id and p.seen>now()-interval '15 seconds'
    and p.user_id<>${who} and (p.user_id=f.owner_id or exists(select 1 from enigma.members active where active.file_id=f.id and active.user_id=p.user_id))) end as peers
   from enigma.files f left join enigma.members m on m.file_id=f.id and m.user_id=${who}
   where f.id=${id} and (f.viewer_link or f.owner_id=${who} or m.user_id is not null)`;
    if (!row)
      throw new FileError(
        user ? 403 : 401,
        "This file is private. Check your invitations or ask its owner for access."
      );
    if (a.pointer && who && row.role !== "viewer")
      await sql`insert into enigma.presence(file_id,user_id,pointer)
   values (${id},${who},${JSON.stringify(a.pointer)}::jsonb) on conflict(file_id,user_id) do update set pointer=excluded.pointer,seen=now()`;
    return { ...row, account: who, peers: row.peers ?? [] };
  }
  if (a.action === "save") {
    const [updated] =
      await sql`update enigma.files f set body=${documentBody(a.doc)}::jsonb,revision=revision+1,updated_at=now()
    where id=${id} and revision=${a.revision} and
    (owner_id=${who} or exists(select 1 from enigma.members m where m.file_id=f.id and m.user_id=${who} and role='editor')) returning revision`;
    if (!updated) {
      const [allowed] =
        await sql`select 1 from enigma.files f where id=${id} and (owner_id=${who} or exists(select 1 from enigma.members m where m.file_id=f.id and m.user_id=${who} and role='editor'))`;
      if (!allowed) throw new FileError(403, "Editing access is required.");
      throw new FileError(409, "The file changed. Refresh and retry.");
    }
    return { revision: updated.revision };
  }
  if (a.action === "accept" || a.action === "decline") {
    const rows =
      a.action === "accept"
        ? await sql`update enigma.members set user_id=${who} where file_id=${id} and email=${email} and user_id is null and invited_at>now()-interval '7 days' returning role`
        : await sql`delete from enigma.members where file_id=${id} and email=${email} and user_id is null returning role`;
    if (!rows.length)
      throw new FileError(403, "No active invitation for this account.");
    return { ok: true };
  }
  // File ownership is immutable. Check it before listing or changing any grants.
  const [owned] =
    await sql`select viewer_link from enigma.files where id=${id} and owner_id=${who}`;
  if (!owned) throw denied;
  switch (a.action) {
    case "invite":
      if (a.email === email)
        throw new FileError(400, "You already own this file.");
      await sql`insert into enigma.members(file_id,email,role) values(${id},${a.email},${a.role})
    on conflict(file_id,email) do update set role=excluded.role,invited_at=now()`;
      break;
    case "remove":
      await sql`with removed as (delete from enigma.members where file_id=${id} and email=${a.email} returning user_id)
     delete from enigma.presence where file_id=${id} and user_id in (select user_id from removed)`;
      break;
    case "link":
      await sql`update enigma.files set viewer_link=${a.enabled} where id=${id} and owner_id=${who}`;
      break;
    case "members": {
      const members =
        await sql`select email,role,case when user_id is not null then 'Active' when invited_at<=now()-interval '7 days' then 'Expired' else 'Pending' end as status from enigma.members where file_id=${id} order by invited_at`;
      return { members, enabled: owned.viewer_link };
    }
  }
  return { ok: true };
}
