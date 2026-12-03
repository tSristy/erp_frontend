import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;

  if (!token) {
    const loginUrl = new URL("/", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/control-center/:path*",
    "/education/:path*",
    "/hospital/:path*",
    "/student/:path*",
    "/guardian/:path*",
    "/faculty/:path*",
    "/patient/:path*",
  ],
};
