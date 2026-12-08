import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAME,
  SESSION_TTL_SECONDS,
  createSessionToken,
  getAdminSession,
  verifyCredentials,
} from "@/lib/auth";
import { verifyTurnstileForRequest } from "@/lib/turnstile";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, user: session.user });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
      turnstileToken?: string;
      "cf-turnstile-response"?: string;
    };
    const username = (body.username || "").trim();
    const password = body.password || "";

    const remoteIp =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "";
    const turnstileToken = body.turnstileToken || body["cf-turnstile-response"] || "";
    const turnstileCheck = await verifyTurnstileForRequest(turnstileToken, remoteIp, "admin");
    if (!turnstileCheck.success) {
      return NextResponse.json(
        { error: turnstileCheck.error || "Please complete the security verification check." },
        { status: 400 }
      );
    }

    if (!verifyCredentials(username, password)) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";

    const token = createSessionToken(username);
    const res = NextResponse.json({ authenticated: true, user: username });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
