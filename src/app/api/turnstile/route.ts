import { NextResponse } from "next/server";
import { getPublicTurnstileConfig } from "@/lib/turnstile";

export const dynamic = "force-dynamic";

export async function GET() {
  const turnstile = await getPublicTurnstileConfig();
  return NextResponse.json({ turnstile });
}
