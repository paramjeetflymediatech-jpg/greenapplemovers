#!/usr/bin/env node
/**
 * Standalone MySQL setup & seed script.
 * Usage: npm run db:seed
 */
import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";

async function loadEnv() {
  for (const filename of [".env.local", ".env"]) {
    const envPath = path.join(process.cwd(), filename);
    try {
      const content = await fs.readFile(envPath, "utf-8");
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eq = trimmed.indexOf("=");
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        let val = trimmed.slice(eq + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (!(key in process.env)) {
          process.env[key] = val;
        }
      }
    } catch {
      // ignore missing env file
    }
  }
}

async function readJson(file, fallback) {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "cms-data", file), "utf-8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function main() {
  await loadEnv();

  let cfg;
  if (process.env.DATABASE_URL) {
    const parsed = new URL(process.env.DATABASE_URL);
    cfg = {
      host: parsed.hostname || "127.0.0.1",
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username || "root"),
      password: decodeURIComponent(parsed.password || ""),
      database: parsed.pathname.replace(/^\/+/, "") || "greenapplemovers",
    };
  } else {
    cfg = {
      host: process.env.MYSQL_HOST || "127.0.0.1",
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || "greenapplemovers",
    };
  }

  console.log(`Connecting to MySQL at ${cfg.host}:${cfg.port} as ${cfg.user} (db=${cfg.database})...`);
  const schemaSql = await fs.readFile(path.join(process.cwd(), "sql", "schema.sql"), "utf-8");
  const safeDb = cfg.database.replace(/`/g, "");
  const patchedSchema = schemaSql.replace(/`greenapplemovers`/g, `\`${safeDb}\``);

  const useSsl = process.env.MYSQL_SSL === "true";
  const isLocalHost = cfg.host === "127.0.0.1" || cfg.host === "localhost" || cfg.host === "::1";
  const allowPublicKeyRetrieval =
    process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL === "true" ||
    (!useSsl && isLocalHost && process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== "false");

  const conn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    allowPublicKeyRetrieval,
    ssl: useSsl
      ? { rejectUnauthorized: process.env.MYSQL_SSL_REJECT_UNAUTHORIZED !== "false" }
      : undefined,
    multipleStatements: true,
    charset: "utf8mb4",
  });

  await conn.query(patchedSchema);

  const seoMap = await readJson("seo.json", {});
  for (const entry of Object.values(seoMap)) {
    await conn.query(
      `INSERT INTO seo_entries
        (route, category, title, description, keywords, robots, canonical, og_title, og_description, og_image, og_type, twitter_card, twitter_title, twitter_description, twitter_image, json_ld, in_sitemap, priority)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        category=VALUES(category), title=VALUES(title), description=VALUES(description), keywords=VALUES(keywords),
        robots=VALUES(robots), canonical=VALUES(canonical), og_title=VALUES(og_title), og_description=VALUES(og_description),
        og_image=VALUES(og_image), og_type=VALUES(og_type), twitter_card=VALUES(twitter_card),
        twitter_title=VALUES(twitter_title), twitter_description=VALUES(twitter_description),
        twitter_image=VALUES(twitter_image), json_ld=VALUES(json_ld), in_sitemap=VALUES(in_sitemap), priority=VALUES(priority)`,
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

  const blogs = await readJson("blogs.json", []);
  for (const b of blogs) {
    await conn.query(
      `INSERT INTO blogs
        (id, slug, title, category, author, published_at, read_time, excerpt, featured_image, content_html, faqs, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        slug=VALUES(slug), title=VALUES(title), category=VALUES(category), author=VALUES(author),
        published_at=VALUES(published_at), read_time=VALUES(read_time), excerpt=VALUES(excerpt),
        featured_image=VALUES(featured_image), content_html=VALUES(content_html), faqs=VALUES(faqs), status=VALUES(status)`,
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

  // Ensure page_route column exists on pre-existing tables
  const [colRows] = await conn.query(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'faqs' AND COLUMN_NAME = 'page_route'`,
    [safeDb]
  );
  if ((colRows[0]?.cnt ?? 0) === 0) {
    await conn.query(
      `ALTER TABLE \`${safeDb}\`.faqs ADD COLUMN page_route VARCHAR(255) NOT NULL DEFAULT '/faqs' AFTER id, ADD KEY idx_faqs_route_order (page_route, sort_order)`
    );
  }

  const faqs = await readJson("faqs.json", []);
  for (let i = 0; i < faqs.length; i++) {
    const f = faqs[i];
    await conn.query(
      `INSERT INTO faqs (id, page_route, question, answer, category, sort_order, published)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        page_route=VALUES(page_route), question=VALUES(question), answer=VALUES(answer), category=VALUES(category),
        sort_order=VALUES(sort_order), published=VALUES(published)`,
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

  const staticMap = await readJson("static-pages.json", {});
  for (const p of Object.values(staticMap)) {
    await conn.query(
      `INSERT INTO static_pages (route, category, stylesheets, inline_styles, inline_scripts, main_html)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        category=VALUES(category), stylesheets=VALUES(stylesheets), inline_styles=VALUES(inline_styles),
        inline_scripts=VALUES(inline_scripts), main_html=VALUES(main_html)`,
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

  const settings = await readJson("settings.json", {});
  await conn.query(
    `INSERT INTO site_settings (setting_key, setting_value) VALUES ('site_config', ?)
     ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)`,
    [JSON.stringify(settings)]
  );

  await conn.end();
  console.log(
    `MySQL seed complete: ${Object.keys(seoMap).length} SEO entries, ${blogs.length} blogs, ${faqs.length} FAQs, ${Object.keys(staticMap).length} static pages.`
  );
}

main().catch((err) => {
  console.error("MySQL seed failed:", err.message);
  process.exit(1);
});
