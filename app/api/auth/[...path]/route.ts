import { configuredAuth } from "@/lib/auth";
const handlers = configuredAuth()?.handler();
const unavailable = () =>
  Response.json(
    { message: "Sign-in is unavailable on this host." },
    { status: 503 }
  );
export const GET = handlers?.GET ?? unavailable;
export const POST = handlers?.POST ?? unavailable;
