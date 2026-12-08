import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  getTurnstileConfig,
  isTurnstileActive,
  saveTurnstileConfig,
  type TurnstileTheme,
} from "@/lib/turnstile";

function sanitizeForAdmin(cfg: Awaited<ReturnType<typeof getTurnstileConfig>>) {
  return {
    enabled: cfg.enabled,
    active: isTurnstileActive(cfg),
    siteKey: cfg.siteKey,
    hasSecretKey: Boolean(cfg.secretKey),
    theme: cfg.theme,
    protectAdminLogin: cfg.protectAdminLogin,
  };
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const cfg = await getTurnstileConfig();
  return NextResponse.json({ turnstile: sanitizeForAdmin(cfg) });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      enabled?: boolean;
      siteKey?: string;
      secretKey?: string;
      theme?: TurnstileTheme;
      protectAdminLogin?: boolean;
    };
    const saved = await saveTurnstileConfig({
      ...(typeof body.enabled === "boolean" ? { enabled: body.enabled } : {}),
      ...(typeof body.siteKey === "string" ? { siteKey: body.siteKey } : {}),
      ...(typeof body.secretKey === "string" && body.secretKey.trim() !== ""
        ? { secretKey: body.secretKey }
        : {}),
      ...(body.theme === "light" || body.theme === "dark" || body.theme === "auto"
        ? { theme: body.theme }
        : {}),
      ...(typeof body.protectAdminLogin === "boolean"
        ? { protectAdminLogin: body.protectAdminLogin }
        : {}),
    });
    return NextResponse.json({ ok: true, turnstile: sanitizeForAdmin(saved) });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}
