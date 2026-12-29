import { NextRequest, NextResponse } from "next/server";
import { configuredAuth } from "./lib/auth";

// Only handle the OAuth exchange. Local editing needs no account.
export function proxy(request: NextRequest) {
  if (!request.nextUrl.searchParams.has("neon_auth_session_verifier"))
    return NextResponse.next();
  return (
    configuredAuth()?.middleware({
      loginUrl: "/login",
      publicRoutes: ["/editor"],
    })(request) ?? NextResponse.next()
  );
}
export const config = { matcher: ["/editor"] };
