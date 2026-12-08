import fs from "node:fs/promises";
import path from "node:path";
import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
import { getEnvValue } from "./env-file";

const CMS_DIR = path.join(process.cwd(), "cms-data");

interface DbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  allowPublicKeyRetrieval: boolean;
  ssl?: { rejectUnauthorized: boolean };
}

function resolveDbConfig(): DbConfig {
  const dbUrl = getEnvValue("DATABASE_URL");
  let host = getEnvValue("MYSQL_HOST", "127.0.0.1") || "127.0.0.1";
  let port = Number(getEnvValue("MYSQL_PORT", "3306") || 3306);
  let user = getEnvValue("MYSQL_USER", "root") || "root";
  let password = getEnvValue("MYSQL_PASSWORD", "");
  let database = getEnvValue("MYSQL_DATABASE", "greenapplemovers") || "greenapplemovers";

  if (dbUrl) {
    const parsed = new URL(dbUrl);
    host = parsed.hostname || "127.0.0.1";
    port = Number(parsed.port || 3306);
    user = decodeURIComponent(parsed.username || "root");
    password = decodeURIComponent(parsed.password || "");
    database = parsed.pathname.replace(/^\/+/, "") || "greenapplemovers";
  }

  const useSsl = getEnvValue("MYSQL_SSL") === "true";
  const isLocalHost = host === "127.0.0.1" || host === "localhost" || host === "::1";
  const allowPublicKeyRetrieval =
    getEnvValue("MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL") === "true" ||
    (!useSsl && isLocalHost && getEnvValue("MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL") !== "false");

  return {
    host,
    port,
    user,
    password,
    database,
    allowPublicKeyRetrieval,
    ssl: useSsl
      ? { rejectUnauthorized: getEnvValue("MYSQL_SSL_REJECT_UNAUTHORIZED") !== "false" }
      : undefined,
  };
}

const SCHEMA_VERSION = 2;

declare global {
  var __gamMysqlPool: Pool | undefined;
  var __gamMysqlInitPromise: Promise<void> | undefined;
  var __gamMysqlSchemaVersion: number | undefined;
}

export function getPool(): Pool {
  if (!globalThis.__gamMysqlPool) {
    const cfg = resolveDbConfig();
    globalThis.__gamMysqlPool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      allowPublicKeyRetrieval: cfg.allowPublicKeyRetrieval,
      ssl: cfg.ssl,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: "utf8mb4",
    });
  }
  return globalThis.__gamMysqlPool;
}

const TABLE_DDL = [
  `CREATE TABLE IF NOT EXISTS \`seo_entries\` (
    \`route\` VARCHAR(255) NOT NULL,
    \`category\` VARCHAR(32) NOT NULL DEFAULT 'other',
    \`title\` VARCHAR(512) NOT NULL DEFAULT '',
    \`description\` TEXT NOT NULL,
    \`keywords\` TEXT NOT NULL,
    \`robots\` VARCHAR(64) NOT NULL DEFAULT 'index, follow',
    \`canonical\` VARCHAR(512) NOT NULL DEFAULT '',
    \`og_title\` VARCHAR(512) NOT NULL DEFAULT '',
    \`og_description\` TEXT NOT NULL,
    \`og_image\` VARCHAR(512) NOT NULL DEFAULT '',
    \`og_type\` VARCHAR(64) NOT NULL DEFAULT 'website',
    \`twitter_card\` VARCHAR(64) NOT NULL DEFAULT 'summary_large_image',
    \`twitter_title\` VARCHAR(512) NOT NULL DEFAULT '',
    \`twitter_description\` TEXT NOT NULL,
    \`twitter_image\` VARCHAR(512) NOT NULL DEFAULT '',
    \`json_ld\` JSON NOT NULL,
    \`in_sitemap\` TINYINT(1) NOT NULL DEFAULT 1,
    \`priority\` VARCHAR(16) NOT NULL DEFAULT '0.8',
    \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`route\`),
    KEY \`idx_seo_category\` (\`category\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`blogs\` (
    \`id\` VARCHAR(255) NOT NULL,
    \`slug\` VARCHAR(255) NOT NULL,
    \`title\` VARCHAR(512) NOT NULL,
    \`category\` VARCHAR(128) NOT NULL DEFAULT 'Moving Tips',
    \`author\` VARCHAR(191) NOT NULL DEFAULT 'Moving Coordinator',
    \`published_at\` VARCHAR(32) NOT NULL DEFAULT '',
    \`read_time\` VARCHAR(64) NOT NULL DEFAULT '4 min read',
    \`excerpt\` TEXT NOT NULL,
    \`featured_image\` VARCHAR(512) NOT NULL DEFAULT '',
    \`content_html\` LONGTEXT NOT NULL,
    \`faqs\` JSON NOT NULL,
    \`status\` VARCHAR(32) NOT NULL DEFAULT 'published',
    \`views\` INT UNSIGNED NOT NULL DEFAULT 0,
    \`show_views\` TINYINT(1) NOT NULL DEFAULT 1,
    \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uniq_blogs_slug\` (\`slug\`),
    KEY \`idx_blogs_status_date\` (\`status\`, \`published_at\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`faqs\` (
    \`id\` VARCHAR(128) NOT NULL,
    \`page_route\` VARCHAR(255) NOT NULL DEFAULT '/faqs',
    \`question\` TEXT NOT NULL,
    \`answer\` LONGTEXT NOT NULL,
    \`category\` VARCHAR(128) NOT NULL DEFAULT 'General Moving',
    \`sort_order\` INT NOT NULL DEFAULT 1,
    \`published\` TINYINT(1) NOT NULL DEFAULT 1,
    \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`id\`),
    KEY \`idx_faqs_order\` (\`sort_order\`),
    KEY \`idx_faqs_route_order\` (\`page_route\`, \`sort_order\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`static_pages\` (
    \`route\` VARCHAR(255) NOT NULL,
    \`category\` VARCHAR(32) NOT NULL DEFAULT 'other',
    \`stylesheets\` JSON NOT NULL,
    \`inline_styles\` JSON NOT NULL,
    \`inline_scripts\` JSON NOT NULL,
    \`main_html\` LONGTEXT NOT NULL,
    \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`route\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`site_settings\` (
    \`setting_key\` VARCHAR(64) NOT NULL,
    \`setting_value\` LONGTEXT NOT NULL,
    \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`setting_key\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`leads\` (
    \`id\` VARCHAR(128) NOT NULL,
    \`source\` VARCHAR(191) NOT NULL DEFAULT 'website-form',
    \`name\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NOT NULL DEFAULT '',
    \`phone\` VARCHAR(64) NOT NULL DEFAULT '',
    \`move_date\` VARCHAR(64) NOT NULL DEFAULT '',
    \`move_from\` VARCHAR(255) NOT NULL DEFAULT '',
    \`move_to\` VARCHAR(255) NOT NULL DEFAULT '',
    \`move_size\` VARCHAR(128) NOT NULL DEFAULT '',
    \`service_type\` VARCHAR(128) NOT NULL DEFAULT '',
    \`message\` TEXT NOT NULL,
    \`status\` VARCHAR(32) NOT NULL DEFAULT 'new',
    \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`id\`),
    KEY \`idx_leads_created\` (\`created_at\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

async function readSeedFile<T>(filename: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(path.join(CMS_DIR, filename), "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function initializeMysqlAndSeed(): Promise<void> {
  const cfg = resolveDbConfig();
  // Create database if it does not exist yet
  const adminConn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    allowPublicKeyRetrieval: cfg.allowPublicKeyRetrieval,
    ssl: cfg.ssl,
    charset: "utf8mb4",
  });
  try {
    const safeDb = cfg.database.replace(/`/g, "");
    await adminConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${safeDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await adminConn.end();
  }

  const pool = getPool();
  for (const ddl of TABLE_DDL) {
    await pool.query(ddl);
  }

  // Ensure page_route column exists for existing installations
  const [colRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'faqs' AND COLUMN_NAME = 'page_route'`
  );
  if ((colRows[0]?.cnt ?? 0) === 0) {
    await pool.query(
      `ALTER TABLE faqs ADD COLUMN page_route VARCHAR(255) NOT NULL DEFAULT '/faqs' AFTER id, ADD KEY idx_faqs_route_order (page_route, sort_order)`
    );
  }

  // Ensure blog view tracking columns exist for existing installations
  const [blogColRows] = await pool.query<RowDataPacket[]>(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'blogs' AND COLUMN_NAME IN ('views', 'show_views')`
  );
  const existingBlogCols = new Set(blogColRows.map((r) => String(r.COLUMN_NAME)));
  if (!existingBlogCols.has("views")) {
    await pool.query(
      `ALTER TABLE blogs ADD COLUMN views INT UNSIGNED NOT NULL DEFAULT 0 AFTER status`
    );
  }
  if (!existingBlogCols.has("show_views")) {
    await pool.query(
      `ALTER TABLE blogs ADD COLUMN show_views TINYINT(1) NOT NULL DEFAULT 1 AFTER views`
    );
  }

  // Seed automatically from cms-data/*.json if tables are empty
  const [seoCountRows] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM seo_entries");
  if ((seoCountRows[0]?.cnt ?? 0) === 0) {
    const seoMap = await readSeedFile<Record<string, Record<string, unknown>>>("seo.json", {});
    for (const entry of Object.values(seoMap)) {
      await pool.query(
        `INSERT IGNORE INTO seo_entries
          (route, category, title, description, keywords, robots, canonical, og_title, og_description, og_image, og_type, twitter_card, twitter_title, twitter_description, twitter_image, json_ld, in_sitemap, priority)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(entry.route || "/"),
          String(entry.category || "other"),
          String(entry.title || ""),
          String(entry.description || ""),
          String(entry.keywords || ""),
          String(entry.robots || "index, follow"),
          String(entry.canonical || ""),
          String(entry.ogTitle || ""),
          String(entry.ogDescription || ""),
          String(entry.ogImage || ""),
          String(entry.ogType || "website"),
          String(entry.twitterCard || "summary_large_image"),
          String(entry.twitterTitle || ""),
          String(entry.twitterDescription || ""),
          String(entry.twitterImage || ""),
          JSON.stringify(entry.jsonLd ?? []),
          entry.inSitemap === false ? 0 : 1,
          String(entry.priority || "0.8"),
        ]
      );
    }
  }

  const [blogCountRows] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM blogs");
  if ((blogCountRows[0]?.cnt ?? 0) === 0) {
    const blogs = await readSeedFile<Array<Record<string, unknown>>>("blogs.json", []);
    for (const b of blogs) {
      await pool.query(
        `INSERT IGNORE INTO blogs
          (id, slug, title, category, author, published_at, read_time, excerpt, featured_image, content_html, faqs, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(b.id || b.slug),
          String(b.slug),
          String(b.title || ""),
          String(b.category || "Moving Tips"),
          String(b.author || "Moving Coordinator"),
          String(b.publishedAt || ""),
          String(b.readTime || "4 min read"),
          String(b.excerpt || ""),
          String(b.featuredImage || ""),
          String(b.contentHtml || ""),
          JSON.stringify(b.faqs ?? []),
          String(b.status || "published"),
        ]
      );
    }
  }

  const [faqCountRows] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM faqs");
  if ((faqCountRows[0]?.cnt ?? 0) === 0) {
    const faqs = await readSeedFile<Array<Record<string, unknown>>>("faqs.json", []);
    for (let i = 0; i < faqs.length; i++) {
      const f = faqs[i];
      await pool.query(
        `INSERT IGNORE INTO faqs (id, page_route, question, answer, category, sort_order, published)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          String(f.id || `faq-${i + 1}`),
          String(f.pageRoute || "/faqs"),
          String(f.question || ""),
          String(f.answer || ""),
          String(f.category || "General Moving"),
          Number(f.order ?? i + 1),
          f.published === false ? 0 : 1,
        ]
      );
    }
  }

  const [staticCountRows] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS cnt FROM static_pages");
  if ((staticCountRows[0]?.cnt ?? 0) === 0) {
    const staticMap = await readSeedFile<Record<string, Record<string, unknown>>>("static-pages.json", {});
    for (const p of Object.values(staticMap)) {
      await pool.query(
        `INSERT IGNORE INTO static_pages (route, category, stylesheets, inline_styles, inline_scripts, main_html)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          String(p.route || "/"),
          String(p.category || "other"),
          JSON.stringify(p.stylesheets ?? []),
          JSON.stringify(p.inlineStyles ?? []),
          JSON.stringify(p.inlineScripts ?? []),
          String(p.mainHtml || ""),
        ]
      );
    }
  }

  const [settingsRows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM site_settings WHERE setting_key = 'site_config'"
  );
  if ((settingsRows[0]?.cnt ?? 0) === 0) {
    const settings = await readSeedFile<Record<string, unknown>>("settings.json", {});
    if (Object.keys(settings).length > 0) {
      await pool.query(
        `INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES ('site_config', ?)`,
        [JSON.stringify(settings)]
      );
    }
  }
}

export async function ensureDb(): Promise<Pool> {
  if (
    !globalThis.__gamMysqlInitPromise ||
    globalThis.__gamMysqlSchemaVersion !== SCHEMA_VERSION
  ) {
    globalThis.__gamMysqlSchemaVersion = SCHEMA_VERSION;
    globalThis.__gamMysqlInitPromise = initializeMysqlAndSeed().catch((err) => {
      globalThis.__gamMysqlInitPromise = undefined;
      globalThis.__gamMysqlSchemaVersion = undefined;
      throw err;
    });
  }
  await globalThis.__gamMysqlInitPromise;
  return getPool();
}
