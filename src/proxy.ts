import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export async function proxy(req: NextRequest) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const authed = !!secret && (await verifySessionToken(token, secret));

  if (!authed) {
    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/push/:path*"],
};
