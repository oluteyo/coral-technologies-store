import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Quick gate for /admin: no session cookie → straight to the login page.
 *
 * This only looks for the cookie; it doesn't prove the session is valid.
 * The real checks (valid session, active account, role permission) happen
 * on the server in every admin page and action (src/server/admin/auth.ts).
 */
const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/set-password"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_ADMIN_PATHS.some((p) => pathname === p)) return NextResponse.next();

  if (!getSessionCookie(request, { cookiePrefix: "coral-admin" })) {
    const login = new URL("/admin/login", request.url);
    if (pathname !== "/admin") login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
