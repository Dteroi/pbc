import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/* =======================
   PUBLIC PATH HANDLING
======================= */

const PUBLIC_PATH_PREFIXES = [
  "/_next",
  "/favicon",
  "/logo",
  "/.well-known",
];

const PUBLIC_FILE_REGEX = /\.(png|jpg|jpeg|svg|webp|ico|css|js)$/i;

function shouldBypass(pathname: string): boolean {
  return (
    PUBLIC_PATH_PREFIXES.some((p) => pathname.startsWith(p)) ||
    PUBLIC_FILE_REGEX.test(pathname)
  );
}

/* =======================
   LOGGING (DEV ONLY)
======================= */

function logProxy(event: string, meta?: Record<string, any>) {
  if (process.env.NODE_ENV !== "production") {
    console.log("[PROXY]", event, meta ?? "");
  }
}

/* =======================
   MIDDLEWARE
======================= */

export async function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const res = NextResponse.next();

  // ✅ Static assets & public files
  if (shouldBypass(pathname)) {
    return res;
  }

  // ✅ Auth routes
  if (pathname.startsWith("/auth")) {
    return res;
  }

  // ✅ RSC prefetch/navigation
  if (searchParams.has("_rsc")) {
    return res;
  }

const isProduction = process.env.NODE_ENV === "production";

const supabase = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    cookies: {
      get(name) {
        return req.cookies.get(name)?.value;
      },
      set(name, value, options) {
        res.cookies.set({
          name,
          value,
          ...options,
          secure: isProduction, // ✅ HTTPS in prod, HTTP in dev
          sameSite: "lax",
          path: "/",
        });
      },
      remove(name, options) {
        res.cookies.set({
          name,
          value: "",
          ...options,
          secure: isProduction,
          sameSite: "lax",
          path: "/",
          maxAge: 0,
        });
      },
    },
  }
);


  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    logProxy("NO_SESSION", { path: pathname });
    return NextResponse.redirect(new URL("/auth/login", req.url));
  }

  const { data: member, error } = await supabase
    .from("members")
    .select("status")
    .eq("user_id", session.user.id)
    .single();

  if (error || !member) {
    logProxy("NO_MEMBER", { userId: session.user.id });
    return NextResponse.redirect(new URL("/auth/pending", req.url));
  }

  if (member.status !== "APPROVED") {
    logProxy("NOT_APPROVED", { userId: session.user.id });
    return NextResponse.redirect(new URL("/auth/pending", req.url));
  }

  return res;
}

export const config = {
  matcher: ["/((?!api).*)"],
};
