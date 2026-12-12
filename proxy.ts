import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/auth/redirect";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isProtected = pathname === "/" || pathname === "/historico" || pathname.startsWith("/historico/") || pathname.startsWith("/conta/") || pathname === "/redefinir-senha";
  let response = NextResponse.next({ request });
  const privateHeaders = (result: NextResponse) => {
    result.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
    result.headers.set("Pragma", "no-cache");
    result.headers.set("Expires", "0");
    return result;
  };
  const loginRedirect = () => {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", safeNextPath(`${pathname}${request.nextUrl.search}`));
    const redirected = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirected.cookies.set(cookie));
    for (const name of ["cache-control", "pragma", "expires"]) {
      const value = response.headers.get(name);
      if (value) redirected.headers.set(name, value);
    }
    return privateHeaders(redirected);
  };

  if (!isSupabaseConfigured()) return isProtected ? loginRedirect() : privateHeaders(response);

  const { url, publishableKey } = getSupabaseConfig();
  const supabase = createServerClient(url, publishableKey, {
    cookieOptions: { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        if (headers) Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (isProtected && (error || !user)) return loginRedirect();
  } catch {
    if (isProtected) return loginRedirect();
  }
  return privateHeaders(response);
}

export const config = {
  matcher: ["/", "/historico/:path*", "/conta/:path*", "/login", "/cadastro", "/recuperar-senha", "/redefinir-senha", "/auth/:path*", "/api/:path*"],
};
