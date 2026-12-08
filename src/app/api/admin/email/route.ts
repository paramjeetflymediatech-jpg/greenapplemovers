import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  getSmtpStatus,
  saveRecipientSettings,
  sendTestEmail,
} from "@/lib/mailer";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const smtp = await getSmtpStatus();
  return NextResponse.json({ smtp });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      to?: string | string[];
      cc?: string | string[];
      bcc?: string | string[];
      autoReply?: boolean;
    };
    await saveRecipientSettings(body);
    const smtp = await getSmtpStatus();
    return NextResponse.json({ ok: true, smtp });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, message: msg }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as { to?: string };
    const result = await sendTestEmail(body.to);
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, message: msg }, { status: 400 });
  }
}
