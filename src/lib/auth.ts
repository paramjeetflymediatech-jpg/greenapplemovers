import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "gam_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "gam-cms-dev-secret-change-in-production-9f4c2a1b";
}

export function getAdminCredentials() {
  return {
    username: process.env.ADMIN_USERNAME || "admin",
    password: process.env.ADMIN_PASSWORD || "GreenApple@2026",
  };
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", getSecret()).update(payloadB64).digest("base64url");
}

export function createSessionToken(username: string): string {
  const payload = JSON.stringify({
    user: username,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  const payloadB64 = Buffer.from(payload, "utf-8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): { user: string } | null {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf-8")) as {
      user: string;
      exp: number;
    };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { user: parsed.user };
  } catch {
    return null;
  }
}

export function verifyCredentials(username: string, password: string): boolean {
  const expected = getAdminCredentials();
  const uMatch =
    username.length === expected.username.length &&
    crypto.timingSafeEqual(Buffer.from(username), Buffer.from(expected.username));
  const pMatch =
    password.length === expected.password.length &&
    crypto.timingSafeEqual(Buffer.from(password), Buffer.from(expected.password));
  return uMatch && pMatch;
}

export async function getAdminSession(): Promise<{ user: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export { COOKIE_NAME, SESSION_TTL_SECONDS };
