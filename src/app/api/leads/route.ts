import { NextRequest, NextResponse } from "next/server";
import { createLead } from "@/lib/cms";
import { sendLeadEmails } from "@/lib/mailer";
import { verifyTurnstileForRequest } from "@/lib/turnstile";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let payload: Record<string, string> = {};

    if (contentType.includes("application/json")) {
      payload = (await req.json()) as Record<string, string>;
    } else {
      const fd = await req.formData();
      for (const [k, v] of fd.entries()) {
        if (typeof v === "string") payload[k] = v;
      }
    }

    if (payload.website_url || payload.company_name_verify) {
      return NextResponse.json({ ok: true, message: "Thank you!" });
    }

    const remoteIp =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "";
    const turnstileToken =
      payload["cf-turnstile-response"] || payload.turnstileToken || "";
    const turnstileCheck = await verifyTurnstileForRequest(turnstileToken, remoteIp, "lead");
    if (!turnstileCheck.success) {
      return NextResponse.json(
        { error: turnstileCheck.error || "Please complete the Cloudflare security verification." },
        { status: 400 }
      );
    }

    const name = (payload.name || payload.full_name || "").trim();
    const email = (payload.email || "").trim();
    const phone = (payload.phone || "").trim();

    if (!name && !email && !phone) {
      return NextResponse.json(
        { error: "Please provide your name and contact details." },
        { status: 400 }
      );
    }

    const savedLead = await createLead({
      id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      source: payload.source || payload.pageRoute || "website-form",
      name: name || "Website Visitor",
      email,
      phone,
      moveDate: payload.move_date || payload.moveDate || "",
      moveFrom: payload.move_from || payload.origin || payload.moving_from || "",
      moveTo: payload.move_to || payload.destination || payload.moving_to || "",
      moveSize: payload.move_size || payload.property_size || "",
      serviceType: payload.service || payload.service_type || "",
      message: payload.message || payload.notes || payload.details || "",
      status: "new",
    });

    const emailResult = await sendLeadEmails(savedLead);

    return NextResponse.json({
      ok: true,
      emailSent: emailResult.notified,
      message: "Thank you! Our 24/7 Regina dispatch team has received your request and will contact you shortly.",
    });
  } catch {
    return NextResponse.json({ error: "Failed to submit request." }, { status: 400 });
  }
}
