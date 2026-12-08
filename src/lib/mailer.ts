import nodemailer from "nodemailer";
import type { RowDataPacket } from "mysql2/promise";
import type { LeadItem } from "./cms";
import { ensureDb } from "./db";
import { getEnvValue } from "./env-file";

export interface EmailRecipientSettings {
  to: string[];
  cc: string[];
  bcc: string[];
  autoReply: boolean;
}

export function parseEmailList(raw: string | string[] | undefined | null): string[] {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : raw.split(/[,;\n]+/);
  const cleaned = items
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
  return Array.from(new Set(cleaned));
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSmtpConfig() {
  const host = getEnvValue("SMTP_HOST").trim();
  const port = Number(getEnvValue("SMTP_PORT", "587") || 587);
  const secure = getEnvValue("SMTP_SECURE") === "true" || port === 465;
  const user = getEnvValue("SMTP_USER").trim();
  const pass = getEnvValue("SMTP_PASS");
  const from = (getEnvValue("SMTP_FROM") || (user ? `Green Apple Movers <${user}>` : "")).trim();
  const envTo = parseEmailList(getEnvValue("SMTP_TO", "greenapplemoversltd@gmail.com") || "greenapplemoversltd@gmail.com");
  const envCc = parseEmailList(getEnvValue("SMTP_CC"));
  const envBcc = parseEmailList(getEnvValue("SMTP_BCC"));
  const autoReply = getEnvValue("SMTP_SEND_AUTOREPLY") !== "false";

  return { host, port, secure, user, pass, from, envTo, envCc, envBcc, autoReply };
}

export async function getRecipientSettings(): Promise<EmailRecipientSettings> {
  const cfg = getSmtpConfig();
  const fallback: EmailRecipientSettings = {
    to: cfg.envTo.length > 0 ? cfg.envTo : ["greenapplemoversltd@gmail.com"],
    cc: cfg.envCc,
    bcc: cfg.envBcc,
    autoReply: cfg.autoReply,
  };

  try {
    const pool = await ensureDb();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT setting_value FROM site_settings WHERE setting_key = 'email_recipients' LIMIT 1"
    );
    if (!rows[0]?.setting_value) return fallback;
    const raw =
      typeof rows[0].setting_value === "string"
        ? (JSON.parse(rows[0].setting_value) as Partial<EmailRecipientSettings>)
        : (rows[0].setting_value as Partial<EmailRecipientSettings>);
    const to = parseEmailList(raw.to);
    return {
      to: to.length > 0 ? to : fallback.to,
      cc: parseEmailList(raw.cc),
      bcc: parseEmailList(raw.bcc),
      autoReply: typeof raw.autoReply === "boolean" ? raw.autoReply : fallback.autoReply,
    };
  } catch {
    return fallback;
  }
}

export async function saveRecipientSettings(
  input: Partial<{ to: string | string[]; cc: string | string[]; bcc: string | string[]; autoReply: boolean }>
): Promise<EmailRecipientSettings> {
  const current = await getRecipientSettings();
  const nextTo = input.to !== undefined ? parseEmailList(input.to) : current.to;
  if (nextTo.length === 0) {
    throw new Error("At least one valid recipient email address is required.");
  }
  const next: EmailRecipientSettings = {
    to: nextTo,
    cc: input.cc !== undefined ? parseEmailList(input.cc) : current.cc,
    bcc: input.bcc !== undefined ? parseEmailList(input.bcc) : current.bcc,
    autoReply: typeof input.autoReply === "boolean" ? input.autoReply : current.autoReply,
  };
  const pool = await ensureDb();
  await pool.query(
    `INSERT INTO site_settings (setting_key, setting_value) VALUES ('email_recipients', ?)
     ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)`,
    [JSON.stringify(next)]
  );
  return next;
}

export function isSmtpConfigured(): boolean {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

export async function getSmtpStatus() {
  const cfg = getSmtpConfig();
  const recipients = await getRecipientSettings();
  return {
    configured: Boolean(cfg.host && cfg.user && cfg.pass),
    host: cfg.host || "Not set",
    port: cfg.port,
    to: recipients.to.join(", "),
    from: cfg.from || "Not set",
    recipients,
  };
}

function createTransporter() {
  const cfg = getSmtpConfig();
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });
}

function buildLeadAdminHtml(lead: LeadItem): string {
  const rows: Array<[string, string]> = [
    ["Name", lead.name],
    ["Phone", lead.phone || "—"],
    ["Email", lead.email || "—"],
    ["Source Page", lead.source || "website-form"],
    ["Move Date", lead.moveDate || "—"],
    ["Moving From", lead.moveFrom || "—"],
    ["Moving To", lead.moveTo || "—"],
    ["Property / Move Size", lead.moveSize || "—"],
    ["Service Type", lead.serviceType || "—"],
    ["Message / Details", lead.message || "—"],
  ];

  return `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f8fafc; padding:24px;">
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; overflow:hidden;">
      <div style="background:#0d1f1a; color:#ffffff; padding:20px 24px;">
        <div style="font-size:12px; text-transform:uppercase; letter-spacing:0.08em; color:#34d399; font-weight:700;">New Website Inquiry</div>
        <h1 style="margin:6px 0 0; font-size:20px;">Green Apple Movers — Quote Request</h1>
      </div>
      <div style="padding:22px 24px;">
        <table style="width:100%; border-collapse:collapse; font-size:14px;">
          ${rows
            .map(
              ([k, v]) => `
          <tr>
            <td style="padding:9px 10px; border-bottom:1px solid #f1f5f9; color:#64748b; width:165px; font-weight:600; vertical-align:top;">${escapeHtml(k)}</td>
            <td style="padding:9px 10px; border-bottom:1px solid #f1f5f9; color:#0f172a;">${escapeHtml(v)}</td>
          </tr>`
            )
            .join("")}
        </table>
      </div>
      <div style="background:#f8fafc; padding:14px 24px; font-size:12px; color:#64748b;">
        Lead ID: ${escapeHtml(lead.id)} &bull; Saved in MySQL &amp; visible in /admin
      </div>
    </div>
  </div>`;
}

function buildLeadAdminText(lead: LeadItem): string {
  return [
    "New Green Apple Movers Quote / Contact Inquiry",
    `Name: ${lead.name}`,
    `Phone: ${lead.phone || "-"}`,
    `Email: ${lead.email || "-"}`,
    `Source: ${lead.source}`,
    `Move Date: ${lead.moveDate || "-"}`,
    `From: ${lead.moveFrom || "-"}`,
    `To: ${lead.moveTo || "-"}`,
    `Move Size: ${lead.moveSize || "-"}`,
    `Service: ${lead.serviceType || "-"}`,
    `Message: ${lead.message || "-"}`,
    `Lead ID: ${lead.id}`,
  ].join("\n");
}

function buildCustomerAutoReplyHtml(lead: LeadItem): string {
  return `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f8fafc; padding:24px;">
    <div style="max-width:580px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; overflow:hidden;">
      <div style="background:#00a859; color:#ffffff; padding:20px 24px;">
        <h1 style="margin:0; font-size:20px;">We Received Your Moving Inquiry</h1>
      </div>
      <div style="padding:22px 24px; color:#334155; font-size:15px; line-height:1.65;">
        <p style="margin-top:0;">Hi ${escapeHtml(lead.name)},</p>
        <p>Thank you for contacting <strong>Green Apple Movers Ltd.</strong> Our 24/7 Regina dispatch team has received your request and will get back to you shortly with an estimate.</p>
        <p style="margin-bottom:0;">Need immediate assistance? Call us anytime at <strong>+1 (639) 554-4990</strong>.</p>
      </div>
      <div style="background:#f8fafc; padding:14px 24px; font-size:12px; color:#64748b;">
        Green Apple Movers Ltd. &bull; 2125 11th Ave Unit 222, Regina, SK S4P 3X3
      </div>
    </div>
  </div>`;
}

export async function sendLeadEmails(lead: LeadItem): Promise<{
  notified: boolean;
  autoReplied: boolean;
  skippedReason?: string;
  error?: string;
}> {
  if (!isSmtpConfigured()) {
    return {
      notified: false,
      autoReplied: false,
      skippedReason: "SMTP_HOST/SMTP_USER/SMTP_PASS not configured in environment",
    };
  }

  const cfg = getSmtpConfig();
  const recipients = await getRecipientSettings();
  const transporter = createTransporter();

  let notified = false;
  let autoReplied = false;

  try {
    await transporter.sendMail({
      from: cfg.from,
      to: recipients.to,
      cc: recipients.cc.length > 0 ? recipients.cc : undefined,
      bcc: recipients.bcc.length > 0 ? recipients.bcc : undefined,
      replyTo: lead.email || undefined,
      subject: `New Moving Inquiry from ${lead.name} (${lead.source})`,
      text: buildLeadAdminText(lead),
      html: buildLeadAdminHtml(lead),
    });
    notified = true;

    if (recipients.autoReply && lead.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
      await transporter.sendMail({
        from: cfg.from,
        to: lead.email,
        replyTo: recipients.to[0],
        subject: "Thank you for contacting Green Apple Movers Ltd.",
        text: `Hi ${lead.name},\n\nThank you for contacting Green Apple Movers Ltd. Our 24/7 Regina dispatch team has received your request and will contact you shortly.\n\nCall us anytime: +1 (639) 554-4990`,
        html: buildCustomerAutoReplyHtml(lead),
      });
      autoReplied = true;
    }

    return { notified, autoReplied };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[Nodemailer] Failed to send lead email:", message);
    return { notified, autoReplied, error: message };
  }
}

export async function sendTestEmail(toOverride?: string): Promise<{ ok: boolean; message: string }> {
  if (!isSmtpConfigured()) {
    return {
      ok: false,
      message: "SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in .env.",
    };
  }
  const cfg = getSmtpConfig();
  const recipients = await getRecipientSettings();
  const targets = toOverride ? parseEmailList(toOverride) : recipients.to;
  if (targets.length === 0) {
    return { ok: false, message: "No valid recipient email address specified." };
  }

  const transporter = createTransporter();
  await transporter.verify();
  await transporter.sendMail({
    from: cfg.from,
    to: targets,
    cc: !toOverride && recipients.cc.length > 0 ? recipients.cc : undefined,
    bcc: !toOverride && recipients.bcc.length > 0 ? recipients.bcc : undefined,
    subject: "Green Apple Movers CMS — SMTP Test Email",
    text: "Your Nodemailer SMTP configuration is working properly!",
    html: `<p>Your <strong>Green Apple Movers</strong> Nodemailer SMTP configuration is working properly.</p>`,
  });
  return { ok: true, message: `Test email sent successfully to ${targets.join(", ")}` };
}
