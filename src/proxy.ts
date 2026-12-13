import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

const GUEST_ONLY_PATHS = ["/login", "/signup"];
const PUBLIC_PATHS = [...GUEST_ONLY_PATHS, "/auth/confirm", "/pentru-artisti"];

/** Pages for visitors: artists' links, shared collections, ticket links, and the pictures in link previews. */
const isPublic = (pathname: string) =>
  PUBLIC_PATHS.includes(pathname) ||
  pathname.startsWith("/a/") ||
  pathname.startsWith("/f/") ||
  pathname.startsWith("/bilet/") ||
  pathname.startsWith("/opengraph-image");

/** Refreshes the Supabase session and keeps signed-out visitors out of the app. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const config = getSupabaseConfig();

  let response = NextResponse.next({ request });
  let isSignedIn = false;

  if (config) {
    const supabase = createServerClient(config.url, config.anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    });

    // Verifies the token, unlike getSession(). Must run right after creating the client.
    const { data } = await supabase.auth.getClaims();
    isSignedIn = Boolean(data?.claims);
  }

  if (!isSignedIn && !isPublic(pathname)) {
    return redirectTo("/login", request, response);
  }
  if (isSignedIn && GUEST_ONLY_PATHS.includes(pathname)) {
    return redirectTo("/", request, response);
  }
  return response;
}

/** Redirects while keeping any session cookies that were just refreshed. */
function redirectTo(path: string, request: NextRequest, from: NextResponse) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

export const config = {
  matcher: [
    // Everything except Next.js assets, the web manifest and images.
    "/((?!_next/static|_next/image|manifest\\.webmanifest|.*\\.(?:ico|png|svg|jpg|jpeg|webp)$).*)",
  ],
};
