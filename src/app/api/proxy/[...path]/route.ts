import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

async function proxyRequest(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const resolvedParams = await params;
    const path = resolvedParams.path.join("/");
    const searchParams = req.nextUrl.search;
    
    const targetBaseUrl = process.env.NEXT_PUBLIC_ERP_API_BASE_URL || process.env.ERP_API_BASE_URL || "http://localhost:8080";
    const targetUrl = `${targetBaseUrl}/${path}${searchParams}`;

    const cookieStore = await cookies();
    const token = cookieStore.get("accessToken")?.value;
    
    // If no token is present and it's not a public auth, QR, or public admissions route, immediately return 401 Unauthorized
    if (
      !token &&
      !path.startsWith("api/v1/auth") &&
      !path.startsWith("auth") &&
      !path.startsWith("api/v1/pos/restaurant/qr") &&
      !path.startsWith("api/v1/education/public")
    ) {
      return NextResponse.json({ success: false, message: "Unauthorized. Please log in." }, { status: 401 });
    }

    const headers = new Headers(req.headers);
    // Remove hop-by-hop headers to avoid backend issues
    headers.delete("host");
    headers.delete("connection");
    headers.delete("content-length");

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const options: RequestInit = {
      method: req.method,
      headers,
      redirect: "manual",
    };

    if (req.method !== "GET" && req.method !== "HEAD") {
      // Forward raw bytes so both JSON and multipart/form-data file uploads remain intact
      const bodyBuffer = await req.arrayBuffer();
      if (bodyBuffer.byteLength > 0) {
        options.body = bodyBuffer;
      }
    }

    const response = await fetch(targetUrl, options);

    if (
      response.status === 404 &&
      (path.startsWith("api/v1/warranty-management") ||
        path.startsWith("api/v1/asset-management"))
    ) {
      return NextResponse.json(
        { success: true, data: null, fallback: true },
        { status: 200 },
      );
    }

    const responseHeaders = new Headers(response.headers);
    responseHeaders.delete("content-encoding"); // Let Next.js handle compression

    return new NextResponse(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch (error: any) {
    console.error("Proxy error:", error);
    return NextResponse.json({ success: false, message: "Proxy error", error: error.message }, { status: 500 });
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
export const PATCH = proxyRequest;
