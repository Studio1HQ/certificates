import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin-auth";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/oragniser") || pathname.startsWith("/admin")) {
    return NextResponse.redirect(new URL(pathname.replace(/^\/(oragniser|admin)/, "/organiser") + search, request.url), 308);
  }

  const signedIn = await isAdminToken(request.cookies.get(ADMIN_COOKIE)?.value);

  if (pathname === "/organiser/login") {
    // Already signed in: go straight back to where they were heading.
    if (signedIn) {
      const next = request.nextUrl.searchParams.get("next");
      const target = next && next.startsWith("/organiser") && !next.startsWith("//") ? next : "/organiser";
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  if (signedIn) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }

  // Not signed in: sign in, then come back to this exact page.
  const login = new URL("/organiser/login", request.url);
  if (pathname !== "/organiser") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/organiser", "/organiser/:path*", "/oragniser/:path*", "/oragniser", "/admin", "/admin/:path*"] };
