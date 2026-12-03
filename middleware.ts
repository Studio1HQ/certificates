import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin-auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/oragniser") || pathname.startsWith("/admin")) {
    return NextResponse.redirect(new URL(pathname.replace(/^\/(oragniser|admin)/, "/organiser"), request.url), 308);
  }
  if (pathname === "/organiser/login") return NextResponse.next();
  if (await isAdminToken(request.cookies.get(ADMIN_COOKIE)?.value)) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }
  const login = new URL("/organiser/login", request.url);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/organiser", "/organiser/:path*", "/oragniser/:path*", "/oragniser", "/admin", "/admin/:path*"] };
