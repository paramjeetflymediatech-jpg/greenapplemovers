import fs from "node:fs";
import path from "node:path";

interface CachedEnvFile {
  mtimeMs: number;
  vars: Record<string, string>;
}

const envFileCache = new Map<string, CachedEnvFile>();

function parseDotEnvLiteral(content: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("export ")) {
      line = line.slice(7).trimStart();
    }
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    if (!key) continue;

    const rawVal = line.slice(eq + 1);
    const trimmed = rawVal.trim();

    if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
      vars[key] = trimmed
        .slice(1, -1)
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, "\r")
        .replace(/\\"/g, '"')
        .replace(/\\\$/g, "$");
    } else if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) {
      vars[key] = trimmed.slice(1, -1);
    } else {
      // Keep unquoted characters like `$` and `#` verbatim without variable expansion.
      vars[key] = trimmed;
    }
  }
  return vars;
}

function readEnvFileCached(filename: string): Record<string, string> {
  const filePath = path.join(process.cwd(), filename);
  try {
    const stat = fs.statSync(filePath);
    const cached = envFileCache.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs) {
      return cached.vars;
    }
    const content = fs.readFileSync(filePath, "utf-8");
    const vars = parseDotEnvLiteral(content);
    envFileCache.set(filePath, { mtimeMs: stat.mtimeMs, vars });
    return vars;
  } catch {
    envFileCache.delete(filePath);
    return {};
  }
}

/**
 * Reads an environment variable cleanly:
 * 1. `.env.local` (literal, no `$` variable expansion, live mtime reload)
 * 2. `.env` (literal, no `$` variable expansion, live mtime reload)
 * 3. `process.env[key]`
 * 4. `fallback`
 */
export function getEnvValue(key: string, fallback = ""): string {
  const localVars = readEnvFileCached(".env.local");
  if (Object.prototype.hasOwnProperty.call(localVars, key)) {
    return localVars[key];
  }
  const envVars = readEnvFileCached(".env");
  if (Object.prototype.hasOwnProperty.call(envVars, key)) {
    return envVars[key];
  }
  const procVal = process.env[key];
  if (procVal !== undefined) {
    return procVal;
  }
  return fallback;
}
