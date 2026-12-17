import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  getSiteThemeConfig,
  saveSiteThemeConfig,
  type SiteThemeConfig,
} from "@/lib/cms";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const config = await getSiteThemeConfig();
  return NextResponse.json({ config });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<SiteThemeConfig>;
    const saved = await saveSiteThemeConfig(body);
    return NextResponse.json({ ok: true, config: saved });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}
