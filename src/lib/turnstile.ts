import type { RowDataPacket } from "mysql2/promise";
import { ensureDb } from "@/lib/db";
import { getEnvValue } from "@/lib/env-file";

export type TurnstileTheme = "light" | "dark" | "auto";

export interface TurnstileConfig {
  enabled: boolean;
  siteKey: string;
  secretKey: string;
  theme: TurnstileTheme;
  protectAdminLogin: boolean;
}

export interface PublicTurnstileConfig {
  enabled: boolean;
  siteKey: string;
  theme: TurnstileTheme;
  protectAdminLogin: boolean;
}

interface StoredTurnstileConfig {
  enabled?: boolean;
  siteKey?: string;
  secretKey?: string;
  theme?: TurnstileTheme;
  protectAdminLogin?: boolean;
}

function getEnvDefaults(): TurnstileConfig {
  const siteKey = (
    getEnvValue("NEXT_PUBLIC_TURNSTILE_SITE_KEY") ||
    getEnvValue("TURNSTILE_SITE_KEY")
  ).trim();
  const secretKey = getEnvValue("TURNSTILE_SECRET_KEY").trim();
  const themeRaw = getEnvValue("TURNSTILE_THEME", "light").trim().toLowerCase();
  const theme: TurnstileTheme =
    themeRaw === "dark" || themeRaw === "auto" ? themeRaw : "light";
  const enabledEnv = getEnvValue("TURNSTILE_ENABLED");
  const enabled = enabledEnv ? enabledEnv !== "false" : Boolean(siteKey && secretKey);
  const protectAdminLogin = getEnvValue("TURNSTILE_PROTECT_ADMIN_LOGIN") === "true";

  return { enabled, siteKey, secretKey, theme, protectAdminLogin };
}

export async function getTurnstileConfig(): Promise<TurnstileConfig> {
  const envDefaults = getEnvDefaults();
  try {
    const pool = await ensureDb();
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT setting_value FROM site_settings WHERE setting_key = 'turnstile_config' LIMIT 1"
    );
    if (!rows[0]?.setting_value) return envDefaults;
    const raw =
      typeof rows[0].setting_value === "string"
        ? (JSON.parse(rows[0].setting_value) as StoredTurnstileConfig)
        : (rows[0].setting_value as StoredTurnstileConfig);

    const theme: TurnstileTheme =
      raw.theme === "dark" || raw.theme === "auto" || raw.theme === "light"
        ? raw.theme
        : envDefaults.theme;

    return {
      enabled: typeof raw.enabled === "boolean" ? raw.enabled : envDefaults.enabled,
      siteKey: raw.siteKey?.trim() || envDefaults.siteKey,
      secretKey: raw.secretKey?.trim() || envDefaults.secretKey,
      theme,
      protectAdminLogin:
        typeof raw.protectAdminLogin === "boolean"
          ? raw.protectAdminLogin
          : envDefaults.protectAdminLogin,
    };
  } catch {
    return envDefaults;
  }
}

export async function saveTurnstileConfig(
  input: Partial<TurnstileConfig>
): Promise<TurnstileConfig> {
  const current = await getTurnstileConfig();
  const nextTheme: TurnstileTheme =
    input.theme === "dark" || input.theme === "auto" || input.theme === "light"
      ? input.theme
      : current.theme;

  const next: TurnstileConfig = {
    enabled: typeof input.enabled === "boolean" ? input.enabled : current.enabled,
    siteKey: input.siteKey !== undefined ? input.siteKey.trim() : current.siteKey,
    secretKey:
      input.secretKey !== undefined && input.secretKey.trim() !== ""
        ? input.secretKey.trim()
        : current.secretKey,
    theme: nextTheme,
    protectAdminLogin:
      typeof input.protectAdminLogin === "boolean"
        ? input.protectAdminLogin
        : current.protectAdminLogin,
  };

  const pool = await ensureDb();
  await pool.query(
    `INSERT INTO site_settings (setting_key, setting_value) VALUES ('turnstile_config', ?)
     ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)`,
    [JSON.stringify(next)]
  );
  return next;
}

export function isTurnstileActive(cfg: TurnstileConfig): boolean {
  return Boolean(cfg.enabled && cfg.siteKey.trim() && cfg.secretKey.trim());
}

export async function getPublicTurnstileConfig(): Promise<PublicTurnstileConfig> {
  const cfg = await getTurnstileConfig();
  const active = isTurnstileActive(cfg);
  return {
    enabled: active,
    siteKey: active ? cfg.siteKey.trim() : "",
    theme: cfg.theme,
    protectAdminLogin: active && cfg.protectAdminLogin,
  };
}

export async function verifyTurnstileToken(
  token: string,
  secretKey: string,
  remoteIp?: string
): Promise<{ success: boolean; errorCodes?: string[]; error?: string }> {
  const cleanToken = token.trim();
  if (!cleanToken) {
    return { success: false, error: "Please complete the security verification check." };
  }

  const params = new URLSearchParams();
  params.set("secret", secretKey.trim());
  params.set("response", cleanToken);
  if (remoteIp && remoteIp.trim()) {
    params.set("remoteip", remoteIp.trim());
  }

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return { success: false, error: "Security verification service returned an error." };
    }

    const data = (await res.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    if (!data.success) {
      return {
        success: false,
        errorCodes: data["error-codes"] || [],
        error: "Security verification failed. Please complete the challenge again.",
      };
    }

    return { success: true };
  } catch {
    return { success: false, error: "Unable to verify security check. Please try again." };
  }
}

export async function verifyTurnstileForRequest(
  token: string,
  remoteIp?: string,
  scope: "lead" | "admin" = "lead"
): Promise<{ required: boolean; success: boolean; error?: string }> {
  const cfg = await getTurnstileConfig();
  const active = isTurnstileActive(cfg);
  const required = scope === "admin" ? active && cfg.protectAdminLogin : active;

  if (!required) {
    return { required: false, success: true };
  }

  const verified = await verifyTurnstileToken(token, cfg.secretKey, remoteIp);
  return {
    required: true,
    success: verified.success,
    error: verified.error,
  };
}
