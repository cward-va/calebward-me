import { NextResponse } from "next/server";

// Session 3 TODO: protect /vault with a password gate here.
// For now this proxy is a no-op pass-through, kept so that route
// matching infrastructure exists when the protected route is added.
// (Next.js 16 renamed "middleware.ts" → "proxy.ts"; the API is the same.)
export function proxy() {
  return NextResponse.next();
}

export const config = {
  matcher: ["/vault/:path*"],
};
