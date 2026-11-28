import { NextRequest, NextResponse } from "next/server";
export function proxy(req: NextRequest) {
  if (req.cookies.has("ejecta_session")) return NextResponse.next();
  const url = new URL("/login", req.url);
  url.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(url);
}
export const config = {
  matcher: [
    "/studio/:path*",
    "/notebook/:path*",
    "/metrics/:path*",
    "/admin/:path*",
  ],
};
