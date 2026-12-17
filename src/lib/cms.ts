import type { Metadata } from "next";
import { headers } from "next/headers";
import type { RowDataPacket } from "mysql2/promise";
import { ensureDb } from "./db";
import { getEnvValue } from "./env-file";

export interface SeoEntry {
  route: string;
  category: "core" | "service" | "location" | "blog" | "other";
  title: string;
  description: string;
  keywords: string;
  robots: string;
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogType: string;
  twitterCard: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  jsonLd: unknown[];
  inSitemap: boolean;
  priority: string;
  updatedAt: string;
}

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  author: string;
  publishedAt: string;
  readTime: string;
  excerpt: string;
  featuredImage: string;
  contentHtml: string;
  faqs: BlogFaq[];
  status: "published" | "draft";
  views: number;
  showViews: boolean;
  updatedAt: string;
}

export interface BlogViewConfig {
  countViews: boolean;
  showViewsOnPage: boolean;
}

export interface FaqItem {
  id: string;
  pageRoute: string;
  question: string;
  answer: string;
  category: string;
  order: number;
  published: boolean;
  updatedAt: string;
}

export interface StaticPageData {
  route: string;
  category: string;
  stylesheets: string[];
  inlineStyles: string[];
  inlineScripts: string[];
  mainHtml: string;
}

export interface SiteSettings {
  siteName: string;
  baseUrl: string;
  phone: string;
  email: string;
  address: string;
  hours: string;
  themeColor: string;
  analytics: {
    gtag: string;
    googleAds: string;
  };
  defaultOgImage: string;
  sharedTopBarCss: string;
  topBarHtml: string;
  headerHtml: string;
  mobileDrawerHtml: string;
  footerHtml: string;
  whatsappFloatHtml: string;
}

export interface LeadItem {
  id: string;
  source: string;
  name: string;
  email: string;
  phone: string;
  moveDate?: string;
  moveFrom?: string;
  moveTo?: string;
  moveSize?: string;
  serviceType?: string;
  message?: string;
  status: "new" | "contacted" | "quoted" | "archived";
  createdAt: string;
}

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

function toIso(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  if (typeof val === "string") return val;
  return new Date().toISOString();
}

function mapSeoRow(row: RowDataPacket): SeoEntry {
  return {
    route: String(row.route),
    category: (row.category || "other") as SeoEntry["category"],
    title: String(row.title || ""),
    description: String(row.description || ""),
    keywords: String(row.keywords || ""),
    robots: String(row.robots || "index, follow"),
    canonical: String(row.canonical || ""),
    ogTitle: String(row.og_title || ""),
    ogDescription: String(row.og_description || ""),
    ogImage: String(row.og_image || ""),
    ogType: String(row.og_type || "website"),
    twitterCard: String(row.twitter_card || "summary_large_image"),
    twitterTitle: String(row.twitter_title || ""),
    twitterDescription: String(row.twitter_description || ""),
    twitterImage: String(row.twitter_image || ""),
    jsonLd: parseJsonField<unknown[]>(row.json_ld, []),
    inSitemap: Boolean(row.in_sitemap),
    priority: String(row.priority || "0.8"),
    updatedAt: toIso(row.updated_at),
  };
}

function sanitizeFragmentHtml(html: string): string {
  if (!html) return "";
  let result = html;
  for (const tag of ["div", "section", "article", "main", "aside"]) {
    let depth = 0;
    const re = new RegExp(
      `<(/?)(${tag})(?:\\s+(?:"[^"]*"|'[^']*'|[^'">])*)?>`,
      "gi"
    );
    result = result.replace(re, (full, slash: string) => {
      if (full.endsWith("/>")) return full;
      if (slash === "/") {
        if (depth === 0) return "";
        depth--;
        return full;
      }
      depth++;
      return full;
    });
    if (depth > 0) {
      result += `</${tag}>`.repeat(depth);
    }
  }
  return result;
}

function mapBlogRow(row: RowDataPacket): BlogPost {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title || ""),
    category: String(row.category || "Moving Tips"),
    author: String(row.author || "Moving Coordinator"),
    publishedAt: String(row.published_at || ""),
    readTime: String(row.read_time || "4 min read"),
    excerpt: String(row.excerpt || ""),
    featuredImage: String(row.featured_image || ""),
    contentHtml: sanitizeFragmentHtml(String(row.content_html || "")),
    faqs: parseJsonField<BlogFaq[]>(row.faqs, []),
    status: row.status === "draft" ? "draft" : "published",
    views: Math.max(0, Number(row.views ?? 0) || 0),
    showViews: row.show_views === undefined ? true : Boolean(row.show_views),
    updatedAt: toIso(row.updated_at),
  };
}

function mapFaqRow(row: RowDataPacket): FaqItem {
  return {
    id: String(row.id),
    pageRoute: normalizeRoute(String(row.page_route || "/faqs")),
    question: String(row.question || ""),
    answer: String(row.answer || ""),
    category: String(row.category || "General Moving"),
    order: Number(row.sort_order ?? 1),
    published: Boolean(row.published),
    updatedAt: toIso(row.updated_at),
  };
}

function mapLeadRow(row: RowDataPacket): LeadItem {
  return {
    id: String(row.id),
    source: String(row.source || "website-form"),
    name: String(row.name || ""),
    email: String(row.email || ""),
    phone: String(row.phone || ""),
    moveDate: String(row.move_date || ""),
    moveFrom: String(row.move_from || ""),
    moveTo: String(row.move_to || ""),
    moveSize: String(row.move_size || ""),
    serviceType: String(row.service_type || ""),
    message: String(row.message || ""),
    status: (row.status || "new") as LeadItem["status"],
    createdAt: toIso(row.created_at),
  };
}

export function normalizeRoute(route: string): string {
  const trimmed = route.trim();
  if (!trimmed || trimmed === "/") return "/";
  return "/" + trimmed.replace(/^\/+|\/+$/g, "");
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "Green Apple Movers Ltd.",
  baseUrl: "https://greenapplemovers.ca",
  phone: "+1 (639) 554-4990",
  email: "greenapplemoversltd@gmail.com",
  address: "2125 11th Ave Unit 222, Regina, SK S4P 3X3, Canada",
  hours: "Open 24 Hours / 7 Days",
  themeColor: "#00a859",
  analytics: { gtag: "G-ESDG3HKTQE", googleAds: "AW-16923331559" },
  defaultOgImage: "/assets/images/logo.png",
  sharedTopBarCss: "",
  topBarHtml: "",
  headerHtml: "",
  mobileDrawerHtml: "",
  footerHtml: "",
  whatsappFloatHtml: "",
};

export async function getBaseUrl(): Promise<string> {
  try {
    const h = await headers();
    const rawHost = h.get("x-forwarded-host") || h.get("host");
    if (rawHost) {
      const host = rawHost.split(",")[0].trim();
      const rawProto = h.get("x-forwarded-proto");
      const isLocal =
        host.startsWith("localhost") ||
        host.startsWith("127.0.0.1") ||
        host.startsWith("[::1]");
      const proto = rawProto ? rawProto.split(",")[0].trim() : isLocal ? "http" : "https";
      return `${proto}://${host}`;
    }
  } catch {
    // Outside request scope (e.g. static build/CLI)
  }
  const envUrl = getEnvValue("SITE_URL") || getEnvValue("NEXT_PUBLIC_SITE_URL");
  if (envUrl) return envUrl.replace(/\/+$/, "");
  return DEFAULT_SETTINGS.baseUrl;
}

export function normalizeCanonicalUrl(url: string, baseUrl: string): string {
  const rebased = rebaseUrl(url, baseUrl);
  if (!rebased) return "";
  try {
    const parsed = new URL(rebased);
    if (parsed.pathname !== "/") {
      parsed.pathname = parsed.pathname.replace(/\/+$/, "") || "/";
    }
    return parsed.toString();
  } catch {
    if (rebased === "/") return "/";
    return rebased.replace(/\/+$/, "");
  }
}

export function rebaseUrl(url: string, baseUrl: string): string {
  if (!url) return "";
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (url.startsWith("/")) return `${cleanBase}${url}`;
  if (url.startsWith("https://greenapplemovers.ca")) {
    return `${cleanBase}${url.slice("https://greenapplemovers.ca".length)}`;
  }
  if (url.startsWith("http://greenapplemovers.ca")) {
    return `${cleanBase}${url.slice("http://greenapplemovers.ca".length)}`;
  }
  return url;
}

export async function getSettings(): Promise<SiteSettings> {
  const pool = await ensureDb();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT setting_value FROM site_settings WHERE setting_key = 'site_config' LIMIT 1"
  );
  const dynamicBase = await getBaseUrl();
  if (!rows[0]?.setting_value) {
    return { ...DEFAULT_SETTINGS, baseUrl: dynamicBase };
  }
  const parsed = parseJsonField<SiteSettings>(rows[0].setting_value, DEFAULT_SETTINGS);
  return { ...parsed, baseUrl: dynamicBase };
}

export async function getAllSeo(): Promise<Record<string, SeoEntry>> {
  const pool = await ensureDb();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM seo_entries ORDER BY route ASC"
  );
  const map: Record<string, SeoEntry> = {};
  for (const row of rows) {
    const entry = mapSeoRow(row);
    map[entry.route] = entry;
  }
  return map;
}

export async function getSeoForRoute(route: string): Promise<SeoEntry | null> {
  const pool = await ensureDb();
  const norm = normalizeRoute(route);
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM seo_entries WHERE route = ? LIMIT 1",
    [norm]
  );
  return rows[0] ? mapSeoRow(rows[0]) : null;
}

export async function upsertSeoEntry(entry: SeoEntry): Promise<SeoEntry> {
  const pool = await ensureDb();
  const route = normalizeRoute(entry.route);
  await pool.query(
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
      route,
      entry.category || "other",
      entry.title || "",
      entry.description || "",
      entry.keywords || "",
      entry.robots || "index, follow",
      entry.canonical || "",
      entry.ogTitle || "",
      entry.ogDescription || "",
      entry.ogImage || "",
      entry.ogType || "website",
      entry.twitterCard || "summary_large_image",
      entry.twitterTitle || "",
      entry.twitterDescription || "",
      entry.twitterImage || "",
      JSON.stringify(entry.jsonLd ?? []),
      entry.inSitemap ? 1 : 0,
      entry.priority || "0.8",
    ]
  );
  return (await getSeoForRoute(route))!;
}

export async function deleteSeoEntry(route: string): Promise<boolean> {
  const pool = await ensureDb();
  const norm = normalizeRoute(route);
  const [res] = await pool.query("DELETE FROM seo_entries WHERE route = ?", [norm]);
  return (res as { affectedRows: number }).affectedRows > 0;
}

export async function getAllBlogs(includeDrafts = true): Promise<BlogPost[]> {
  const pool = await ensureDb();
  const sql = includeDrafts
    ? "SELECT * FROM blogs ORDER BY published_at DESC, updated_at DESC"
    : "SELECT * FROM blogs WHERE status = 'published' ORDER BY published_at DESC, updated_at DESC";
  const [rows] = await pool.query<RowDataPacket[]>(sql);
  return rows.map(mapBlogRow);
}

export async function getBlogBySlug(slug: string): Promise<BlogPost | null> {
  const pool = await ensureDb();
  const clean = slug.replace(/^\/+|\/+$/g, "");
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM blogs WHERE slug = ? LIMIT 1",
    [clean]
  );
  return rows[0] ? mapBlogRow(rows[0]) : null;
}

export async function saveBlogPost(
  post: Omit<BlogPost, "updatedAt" | "views" | "showViews"> & {
    views?: number;
    showViews?: boolean;
  },
  previousSlug?: string,
  seoOverride?: Partial<SeoEntry>
): Promise<BlogPost> {
  const pool = await ensureDb();
  const cleanSlug = slugify(post.slug || post.title);
  const id = post.id || cleanSlug;
  const now = new Date().toISOString();
  const explicitViews =
    typeof post.views === "number" && Number.isFinite(post.views) && post.views >= 0
      ? Math.floor(post.views)
      : null;
  const showViewsVal = post.showViews === false ? 0 : 1;

  await pool.query(
    `INSERT INTO blogs
      (id, slug, title, category, author, published_at, read_time, excerpt, featured_image, content_html, faqs, status, views, show_views)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
      slug=VALUES(slug), title=VALUES(title), category=VALUES(category), author=VALUES(author),
      published_at=VALUES(published_at), read_time=VALUES(read_time), excerpt=VALUES(excerpt),
      featured_image=VALUES(featured_image), content_html=VALUES(content_html), faqs=VALUES(faqs), status=VALUES(status),
      views=IF(? IS NOT NULL, VALUES(views), views),
      show_views=VALUES(show_views)`,
    [
      id,
      cleanSlug,
      post.title || "",
      post.category || "Moving Tips",
      post.author || "Moving Coordinator",
      post.publishedAt || "",
      post.readTime || "4 min read",
      post.excerpt || "",
      post.featuredImage || "",
      sanitizeFragmentHtml(post.contentHtml || ""),
      JSON.stringify(post.faqs ?? []),
      post.status === "draft" ? "draft" : "published",
      explicitViews ?? 0,
      showViewsVal,
      explicitViews,
    ]
  );

  // Sync SEO entry for this blog route
  if (previousSlug && previousSlug !== cleanSlug) {
    await deleteSeoEntry(`/${previousSlug}`);
  }
  const route = `/${cleanSlug}`;
  const existingSeo = await getSeoForRoute(route);
  const settings = await getSettings();
  const baseUrl = settings.baseUrl.replace(/\/$/, "");
  const imgUrl = post.featuredImage || settings.defaultOgImage;
  const absImg = imgUrl.startsWith("http")
    ? imgUrl
    : `${baseUrl}${imgUrl.startsWith("/") ? "" : "/"}${imgUrl}`;

  const articleJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: absImg,
    author: { "@type": "Organization", name: post.author || "Green Apple Team" },
    publisher: {
      "@type": "MovingCompany",
      name: settings.siteName,
      logo: { "@type": "ImageObject", url: `${baseUrl}/assets/images/logo.png` },
    },
    datePublished: post.publishedAt,
    dateModified: now,
  };

  const jsonLdList: unknown[] = [articleJsonLd];
  if (post.faqs && post.faqs.length > 0) {
    jsonLdList.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: post.faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  await upsertSeoEntry({
    route,
    category: "blog",
    title: seoOverride?.title ?? existingSeo?.title ?? `${post.title} - Green Apple Movers`,
    description: seoOverride?.description ?? existingSeo?.description ?? post.excerpt,
    keywords: seoOverride?.keywords ?? existingSeo?.keywords ?? "movers regina, moving tips, green apple movers",
    robots:
      seoOverride?.robots ??
      (post.status === "published" ? existingSeo?.robots || "index, follow" : "noindex, nofollow"),
    canonical: seoOverride?.canonical
      ? normalizeCanonicalUrl(seoOverride.canonical, baseUrl)
      : `${baseUrl}${route === "/" ? "/" : route}`,
    ogTitle: seoOverride?.ogTitle ?? seoOverride?.title ?? existingSeo?.ogTitle ?? post.title,
    ogDescription:
      seoOverride?.ogDescription ?? seoOverride?.description ?? existingSeo?.ogDescription ?? post.excerpt,
    ogImage: seoOverride?.ogImage ?? post.featuredImage ?? existingSeo?.ogImage ?? settings.defaultOgImage,
    ogType: "article",
    twitterCard: seoOverride?.twitterCard ?? "summary_large_image",
    twitterTitle: seoOverride?.twitterTitle ?? seoOverride?.title ?? post.title,
    twitterDescription: seoOverride?.twitterDescription ?? seoOverride?.description ?? post.excerpt,
    twitterImage: seoOverride?.twitterImage ?? post.featuredImage ?? settings.defaultOgImage,
    jsonLd: seoOverride?.jsonLd ?? jsonLdList,
    inSitemap: post.status === "published",
    priority: existingSeo?.priority ?? "0.7",
    updatedAt: now,
  });

  return (await getBlogBySlug(cleanSlug))!;
}

export async function deleteBlogPost(slug: string): Promise<boolean> {
  const pool = await ensureDb();
  const clean = slug.replace(/^\/+|\/+$/g, "");
  const [res] = await pool.query("DELETE FROM blogs WHERE slug = ? OR id = ?", [clean, clean]);
  const deleted = (res as { affectedRows: number }).affectedRows > 0;
  if (deleted) {
    await deleteSeoEntry(`/${clean}`);
  }
  return deleted;
}

const DEFAULT_BLOG_VIEW_CONFIG: BlogViewConfig = {
  countViews: true,
  showViewsOnPage: true,
};

export async function getBlogViewConfig(): Promise<BlogViewConfig> {
  const pool = await ensureDb();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT setting_value FROM site_settings WHERE setting_key = 'blog_view_config' LIMIT 1"
  );
  if (!rows[0]?.setting_value) return DEFAULT_BLOG_VIEW_CONFIG;
  const parsed = parseJsonField<Partial<BlogViewConfig>>(rows[0].setting_value, {});
  return {
    countViews: parsed.countViews !== false,
    showViewsOnPage: parsed.showViewsOnPage !== false,
  };
}

export async function saveBlogViewConfig(
  cfg: Partial<BlogViewConfig>
): Promise<BlogViewConfig> {
  const current = await getBlogViewConfig();
  const next: BlogViewConfig = {
    countViews: cfg.countViews ?? current.countViews,
    showViewsOnPage: cfg.showViewsOnPage ?? current.showViewsOnPage,
  };
  const pool = await ensureDb();
  await pool.query(
    `INSERT INTO site_settings (setting_key, setting_value) VALUES ('blog_view_config', ?)
     ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)`,
    [JSON.stringify(next)]
  );
  return next;
}

export async function incrementBlogViews(
  slug: string
): Promise<{ counted: boolean; views: number } | null> {
  const pool = await ensureDb();
  const clean = slug.replace(/^\/+|\/+$/g, "");
  if (!clean) return null;

  const config = await getBlogViewConfig();
  if (config.countViews) {
    await pool.query(
      "UPDATE blogs SET views = views + 1 WHERE slug = ? AND status = 'published'",
      [clean]
    );
  }

  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT views FROM blogs WHERE slug = ? AND status = 'published' LIMIT 1",
    [clean]
  );
  if (!rows[0]) return null;
  return {
    counted: config.countViews,
    views: Math.max(0, Number(rows[0].views ?? 0) || 0),
  };
}

export async function getAllFaqs(onlyPublished = false, pageRoute?: string): Promise<FaqItem[]> {
  const pool = await ensureDb();
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (onlyPublished) clauses.push("published = 1");
  if (pageRoute !== undefined) {
    clauses.push("page_route = ?");
    params.push(normalizeRoute(pageRoute));
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const sql = `SELECT * FROM faqs ${where} ORDER BY page_route ASC, sort_order ASC, id ASC`;
  const [rows] = await pool.query<RowDataPacket[]>(sql, params);
  return rows.map(mapFaqRow);
}

export async function upsertFaqItem(item: Omit<FaqItem, "updatedAt">): Promise<FaqItem[]> {
  const pool = await ensureDb();
  const route = normalizeRoute(item.pageRoute || "/faqs");
  await pool.query(
    `INSERT INTO faqs (id, page_route, question, answer, category, sort_order, published)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
      page_route=VALUES(page_route), question=VALUES(question), answer=VALUES(answer), category=VALUES(category),
      sort_order=VALUES(sort_order), published=VALUES(published)`,
    [
      item.id,
      route,
      item.question,
      item.answer,
      item.category || "General Moving",
      item.order,
      item.published ? 1 : 0,
    ]
  );
  return getAllFaqs(false);
}

export async function saveAllFaqs(faqs: FaqItem[]): Promise<FaqItem[]> {
  const pool = await ensureDb();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM faqs");
    for (let i = 0; i < faqs.length; i++) {
      const f = faqs[i];
      await conn.query(
        `INSERT INTO faqs (id, page_route, question, answer, category, sort_order, published)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          f.id || `faq-${i + 1}`,
          normalizeRoute(f.pageRoute || "/faqs"),
          f.question,
          f.answer,
          f.category || "General Moving",
          f.order ?? i + 1,
          f.published ? 1 : 0,
        ]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  return getAllFaqs(false);
}

export async function deleteFaqItem(id: string): Promise<{ deleted: boolean; faqs: FaqItem[] }> {
  const pool = await ensureDb();
  const [existingRows] = await pool.query<RowDataPacket[]>("SELECT page_route FROM faqs WHERE id = ? LIMIT 1", [id]);
  const targetRoute = existingRows[0]?.page_route ? String(existingRows[0].page_route) : null;
  const [res] = await pool.query("DELETE FROM faqs WHERE id = ?", [id]);
  const deleted = (res as { affectedRows: number }).affectedRows > 0;
  if (deleted && targetRoute) {
    const routeFaqs = await getAllFaqs(false, targetRoute);
    for (let i = 0; i < routeFaqs.length; i++) {
      await pool.query("UPDATE faqs SET sort_order = ? WHERE id = ?", [i + 1, routeFaqs[i].id]);
    }
  }
  return { deleted, faqs: await getAllFaqs(false) };
}

export async function getStaticPageByRoute(route: string): Promise<StaticPageData | null> {
  const pool = await ensureDb();
  const norm = normalizeRoute(route);
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM static_pages WHERE route = ? LIMIT 1",
    [norm]
  );
  if (!rows[0]) return null;
  const row = rows[0];
  return {
    route: String(row.route),
    category: String(row.category || "other"),
    stylesheets: parseJsonField<string[]>(row.stylesheets, []),
    inlineStyles: parseJsonField<string[]>(row.inline_styles, []),
    inlineScripts: parseJsonField<string[]>(row.inline_scripts, []),
    mainHtml: String(row.main_html || ""),
  };
}

export async function getAllLeads(): Promise<LeadItem[]> {
  const pool = await ensureDb();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM leads ORDER BY created_at DESC"
  );
  return rows.map(mapLeadRow);
}

export async function createLead(lead: Omit<LeadItem, "createdAt">): Promise<LeadItem> {
  const pool = await ensureDb();
  await pool.query(
    `INSERT INTO leads
      (id, source, name, email, phone, move_date, move_from, move_to, move_size, service_type, message, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      lead.id,
      lead.source || "website-form",
      lead.name || "Website Visitor",
      lead.email || "",
      lead.phone || "",
      lead.moveDate || "",
      lead.moveFrom || "",
      lead.moveTo || "",
      lead.moveSize || "",
      lead.serviceType || "",
      lead.message || "",
      lead.status || "new",
    ]
  );
  const [rows] = await pool.query<RowDataPacket[]>("SELECT * FROM leads WHERE id = ? LIMIT 1", [lead.id]);
  return mapLeadRow(rows[0]);
}

export async function updateLeadStatus(id: string, status: LeadItem["status"]): Promise<LeadItem | null> {
  const pool = await ensureDb();
  const [res] = await pool.query("UPDATE leads SET status = ? WHERE id = ?", [status, id]);
  if ((res as { affectedRows: number }).affectedRows === 0) return null;
  const [rows] = await pool.query<RowDataPacket[]>("SELECT * FROM leads WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? mapLeadRow(rows[0]) : null;
}

export async function deleteLead(id: string): Promise<boolean> {
  const pool = await ensureDb();
  const [res] = await pool.query("DELETE FROM leads WHERE id = ?", [id]);
  return (res as { affectedRows: number }).affectedRows > 0;
}

export async function buildNextMetadata(
  route: string,
  fallback?: { title?: string; description?: string; image?: string; type?: "website" | "article" }
): Promise<Metadata> {
  const [seo, settings, baseUrl] = await Promise.all([
    getSeoForRoute(route),
    getSettings(),
    getBaseUrl(),
  ]);
  const norm = normalizeRoute(route);

  const title = seo?.title || fallback?.title || settings.siteName;
  const description = seo?.description || fallback?.description || "";
  const defaultCanonical = norm === "/" ? `${baseUrl}/` : `${baseUrl}${norm}`;
  const rawCanonical = seo?.canonical || defaultCanonical;
  const canonical = normalizeCanonicalUrl(rawCanonical, baseUrl);
  const rawImg = seo?.ogImage || fallback?.image || settings.defaultOgImage;
  const ogImg = rebaseUrl(rawImg, baseUrl);
  const rawTwImg = seo?.twitterImage || rawImg;
  const twImg = rebaseUrl(rawTwImg, baseUrl);

  const robotsStr = (seo?.robots || "index, follow").toLowerCase();
  const noIndex = robotsStr.includes("noindex");
  const noFollow = robotsStr.includes("nofollow");

  return {
    title,
    description,
    keywords: seo?.keywords || undefined,
    robots: {
      index: !noIndex,
      follow: !noFollow,
    },
    alternates: {
      canonical,
    },
    openGraph: {
      title: seo?.ogTitle || title,
      description: seo?.ogDescription || description,
      url: canonical,
      siteName: settings.siteName,
      type: seo?.ogType === "article" || fallback?.type === "article" ? "article" : "website",
      images: ogImg ? [{ url: ogImg }] : undefined,
    },
    twitter: {
      card: (seo?.twitterCard as "summary_large_image" | "summary") || "summary_large_image",
      title: seo?.twitterTitle || title,
      description: seo?.twitterDescription || description,
      images: twImg ? [twImg] : undefined,
    },
  };
}

export interface SeoFilesConfig {
  robotsTxtMode: "auto" | "custom";
  customRobotsTxt: string;
  llmsTxtMode: "auto" | "custom";
  customLlmsTxt: string;
  llmsIntro: string;
  includeBlogsInLlms: boolean;
  includeFaqsInLlms: boolean;
}

const DEFAULT_SEO_FILES_CONFIG: SeoFilesConfig = {
  robotsTxtMode: "auto",
  customRobotsTxt: "",
  llmsTxtMode: "auto",
  customLlmsTxt: "",
  llmsIntro:
    "Professional, certified, and insured moving company in Regina, Saskatchewan, and across Canada. 24/7 active dispatch with comprehensive residential, commercial, office, and long-distance moving solutions.",
  includeBlogsInLlms: true,
  includeFaqsInLlms: true,
};

export async function getSeoFilesConfig(): Promise<SeoFilesConfig> {
  const pool = await ensureDb();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT setting_value FROM site_settings WHERE setting_key = 'seo_files' LIMIT 1"
  );
  if (!rows[0]?.setting_value) return DEFAULT_SEO_FILES_CONFIG;
  return {
    ...DEFAULT_SEO_FILES_CONFIG,
    ...parseJsonField<Partial<SeoFilesConfig>>(rows[0].setting_value, {}),
  };
}

export async function saveSeoFilesConfig(cfg: Partial<SeoFilesConfig>): Promise<SeoFilesConfig> {
  const current = await getSeoFilesConfig();
  const next: SeoFilesConfig = {
    ...current,
    ...cfg,
  };
  const pool = await ensureDb();
  await pool.query(
    `INSERT INTO site_settings (setting_key, setting_value) VALUES ('seo_files', ?)
     ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)`,
    [JSON.stringify(next)]
  );
  return next;
}

export interface GlobalScriptsConfig {
  headerEnabled: boolean;
  headerScript: string;
  footerEnabled: boolean;
  footerScript: string;
}

const DEFAULT_GLOBAL_SCRIPTS_CONFIG: GlobalScriptsConfig = {
  headerEnabled: false,
  headerScript: "",
  footerEnabled: false,
  footerScript: "",
};

export async function getGlobalScriptsConfig(): Promise<GlobalScriptsConfig> {
  const pool = await ensureDb();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT setting_value FROM site_settings WHERE setting_key = 'global_scripts' LIMIT 1"
  );
  if (!rows[0]?.setting_value) return DEFAULT_GLOBAL_SCRIPTS_CONFIG;
  const raw = parseJsonField<Partial<GlobalScriptsConfig>>(rows[0].setting_value, {});
  return {
    headerEnabled: Boolean(raw.headerEnabled),
    headerScript: typeof raw.headerScript === "string" ? raw.headerScript : "",
    footerEnabled: Boolean(raw.footerEnabled),
    footerScript: typeof raw.footerScript === "string" ? raw.footerScript : "",
  };
}

export async function saveGlobalScriptsConfig(
  cfg: Partial<GlobalScriptsConfig>
): Promise<GlobalScriptsConfig> {
  const current = await getGlobalScriptsConfig();
  const next: GlobalScriptsConfig = {
    headerEnabled:
      typeof cfg.headerEnabled === "boolean" ? cfg.headerEnabled : current.headerEnabled,
    headerScript:
      typeof cfg.headerScript === "string" ? cfg.headerScript : current.headerScript,
    footerEnabled:
      typeof cfg.footerEnabled === "boolean" ? cfg.footerEnabled : current.footerEnabled,
    footerScript:
      typeof cfg.footerScript === "string" ? cfg.footerScript : current.footerScript,
  };
  const pool = await ensureDb();
  await pool.query(
    `INSERT INTO site_settings (setting_key, setting_value) VALUES ('global_scripts', ?)
     ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)`,
    [JSON.stringify(next)]
  );
  return next;
}

export type SiteThemeMode = "default" | "christmas";

export interface SiteThemeConfig {
  theme: SiteThemeMode;
  snowfall: boolean;
  lightsGarland: boolean;
  bannerEnabled: boolean;
  bannerText: string;
}

const DEFAULT_SITE_THEME_CONFIG: SiteThemeConfig = {
  theme: "christmas",
  snowfall: true,
  lightsGarland: true,
  bannerEnabled: true,
  bannerText:
    "Merry Christmas from Green Apple Movers! 24/7 Holiday Moving & Stress-Free Dispatch Across Regina & Canada.",
};

export async function getSiteThemeConfig(): Promise<SiteThemeConfig> {
  const pool = await ensureDb();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT setting_value FROM site_settings WHERE setting_key = 'site_theme' LIMIT 1"
  );
  if (!rows[0]?.setting_value) return DEFAULT_SITE_THEME_CONFIG;
  const raw = parseJsonField<Partial<SiteThemeConfig>>(rows[0].setting_value, {});
  return {
    theme: raw.theme === "default" ? "default" : "christmas",
    snowfall: raw.snowfall !== false,
    lightsGarland: raw.lightsGarland !== false,
    bannerEnabled: raw.bannerEnabled !== false,
    bannerText:
      typeof raw.bannerText === "string" && raw.bannerText.trim()
        ? raw.bannerText
        : DEFAULT_SITE_THEME_CONFIG.bannerText,
  };
}

export async function saveSiteThemeConfig(
  cfg: Partial<SiteThemeConfig>
): Promise<SiteThemeConfig> {
  const current = await getSiteThemeConfig();
  const next: SiteThemeConfig = {
    theme: cfg.theme === "default" || cfg.theme === "christmas" ? cfg.theme : current.theme,
    snowfall: typeof cfg.snowfall === "boolean" ? cfg.snowfall : current.snowfall,
    lightsGarland:
      typeof cfg.lightsGarland === "boolean" ? cfg.lightsGarland : current.lightsGarland,
    bannerEnabled:
      typeof cfg.bannerEnabled === "boolean" ? cfg.bannerEnabled : current.bannerEnabled,
    bannerText:
      typeof cfg.bannerText === "string" ? cfg.bannerText.trim() : current.bannerText,
  };
  const pool = await ensureDb();
  await pool.query(
    `INSERT INTO site_settings (setting_key, setting_value) VALUES ('site_theme', ?)
     ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)`,
    [JSON.stringify(next)]
  );
  return next;
}

function rebaseJsonValue(val: unknown, baseUrl: string): unknown {
  if (typeof val === "string") {
    if (
      val.startsWith("https://greenapplemovers.ca") ||
      val.startsWith("http://greenapplemovers.ca")
    ) {
      return rebaseUrl(val, baseUrl);
    }
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => rebaseJsonValue(item, baseUrl));
  }
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = rebaseJsonValue(v, baseUrl);
    }
    return out;
  }
  return val;
}

export async function getRouteHeadData(pathname: string): Promise<{
  jsonLd: unknown[];
  stylesheets: string[];
  inlineStyles: string[];
}> {
  const norm = normalizeRoute(pathname);
  if (norm.startsWith("/admin")) {
    return { jsonLd: [], stylesheets: [], inlineStyles: [] };
  }

  const [seo, baseUrl] = await Promise.all([getSeoForRoute(norm), getBaseUrl()]);

  let stylesheets: string[] = [];
  let inlineStyles: string[] = [];
  let jsonLd: unknown[] = seo?.jsonLd ?? [];

  if (norm === "/faqs") {
    stylesheets = ["/assets/css/faqs.css"];
    const faqs = await getAllFaqs(true, "/faqs");
    const baseSchemas = jsonLd.filter(
      (b) => !(typeof b === "object" && b !== null && (b as Record<string, unknown>)["@type"] === "FAQPage")
    );
    if (faqs.length > 0) {
      jsonLd = [
        ...baseSchemas,
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.answer.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
            },
          })),
        },
      ];
    }
  } else if (norm !== "/blog" && norm !== "/sitemap" && norm !== "/robots" && norm !== "/llms") {
    const [staticPage, pageFaqs] = await Promise.all([
      getStaticPageByRoute(norm),
      getAllFaqs(true, norm),
    ]);
    if (staticPage) {
      stylesheets = staticPage.stylesheets;
      inlineStyles = staticPage.inlineStyles;
      if (pageFaqs.length > 0) {
        const baseSchemas = jsonLd.filter(
          (b) => !(typeof b === "object" && b !== null && (b as Record<string, unknown>)["@type"] === "FAQPage")
        );
        jsonLd = [
          ...baseSchemas,
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: pageFaqs.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: f.answer.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
              },
            })),
          },
        ];
      }
    }
  }

  return {
    jsonLd: jsonLd.map((block) => rebaseJsonValue(block, baseUrl)),
    stylesheets,
    inlineStyles,
  };
}

export async function buildRobotsTxt(): Promise<{ content: string; config: SeoFilesConfig }> {
  const [baseUrl, config] = await Promise.all([getBaseUrl(), getSeoFilesConfig()]);
  if (config.robotsTxtMode === "custom" && config.customRobotsTxt.trim()) {
    return { content: config.customRobotsTxt, config };
  }
  const content = [
    "User-agent: *",
    "Allow: /",
    "Allow: /sitemap.xml",
    "Allow: /llms.txt",
    "Disallow: /admin/",
    "Disallow: /api/",
    "",
    `Sitemap: ${baseUrl}/sitemap.xml`,
    "",
  ].join("\n");
  return { content, config };
}

export async function buildLlmsTxt(): Promise<{ content: string; config: SeoFilesConfig }> {
  const [settings, baseUrl, seoAll, blogs, faqs, config] = await Promise.all([
    getSettings(),
    getBaseUrl(),
    getAllSeo(),
    getAllBlogs(false),
    getAllFaqs(true),
    getSeoFilesConfig(),
  ]);

  if (config.llmsTxtMode === "custom" && config.customLlmsTxt.trim()) {
    return { content: config.customLlmsTxt, config };
  }

  const lines: string[] = [
    `# ${settings.siteName}`,
    "",
    `> ${config.llmsIntro || DEFAULT_SEO_FILES_CONFIG.llmsIntro}`,
    "",
    `- Website: ${baseUrl}/`,
    `- Phone: ${settings.phone}`,
    `- Email: ${settings.email}`,
    `- Address: ${settings.address}`,
    `- Hours: ${settings.hours}`,
    `- Sitemap: ${baseUrl}/sitemap.xml`,
    "",
  ];

  const entries = Object.values(seoAll).filter(
    (s) => s.inSitemap && !(s.robots || "").toLowerCase().includes("noindex")
  );
  const core = entries.filter((s) => s.category === "core");
  const services = entries.filter((s) => s.category === "service");
  const locations = entries.filter((s) => s.category === "location");

  const fmtLink = (s: SeoEntry) => {
    const url = `${baseUrl}${s.route === "/" ? "/" : s.route}`;
    const label = (s.title || s.route).split("|")[0].split(" - ")[0].trim();
    return `- [${label}](${url})${s.description ? `: ${s.description.slice(0, 140)}` : ""}`;
  };

  if (core.length > 0) {
    lines.push("## Core Pages");
    core.forEach((s) => lines.push(fmtLink(s)));
    lines.push("");
  }

  if (services.length > 0) {
    lines.push("## Moving Services");
    services.forEach((s) => lines.push(fmtLink(s)));
    lines.push("");
  }

  if (locations.length > 0) {
    lines.push("## Service Locations in Saskatchewan");
    locations.forEach((s) => lines.push(fmtLink(s)));
    lines.push("");
  }

  if (config.includeBlogsInLlms && blogs.length > 0) {
    lines.push("## Moving Guides & Relocation Blog");
    blogs.forEach((b) => {
      lines.push(`- [${b.title}](${baseUrl}/${b.slug}): ${b.excerpt}`);
    });
    lines.push("");
  }

  if (config.includeFaqsInLlms && faqs.length > 0) {
    lines.push("## Frequently Asked Questions");
    faqs.forEach((f) => {
      lines.push(`- **${f.question}** ${f.answer.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}`);
    });
    lines.push("");
  }

  return { content: lines.join("\n"), config };
}
