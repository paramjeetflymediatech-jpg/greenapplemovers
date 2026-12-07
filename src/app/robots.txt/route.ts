import { NextResponse } from "next/server";
import { buildRobotsTxt } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function GET() {
  const { content } = await buildRobotsTxt();
  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
