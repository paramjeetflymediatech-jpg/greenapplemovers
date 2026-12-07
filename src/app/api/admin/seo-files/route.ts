import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  SeoFilesConfig,
  buildLlmsTxt,
  buildRobotsTxt,
  saveSeoFilesConfig,
} from "@/lib/cms";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [robots, llms] = await Promise.all([buildRobotsTxt(), buildLlmsTxt()]);
  return NextResponse.json({
    config: llms.config,
    robotsPreview: robots.content,
    llmsPreview: llms.content,
  });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<SeoFilesConfig>;
    const saved = await saveSeoFilesConfig(body);
    const [robots, llms] = await Promise.all([buildRobotsTxt(), buildLlmsTxt()]);
    return NextResponse.json({
      config: saved,
      robotsPreview: robots.content,
      llmsPreview: llms.content,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}
