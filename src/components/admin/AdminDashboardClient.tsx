"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { FaqItem, LeadItem, SeoEntry, SeoFilesConfig } from "@/lib/cms";
import { SeoEditorDialog } from "./SeoEditorDialog";
import { BlogEditorDialog, type AdminBlogRecord } from "./BlogEditorDialog";
import { FaqEditorDialog } from "./FaqEditorDialog";
import { MediaPickerDialog, type MediaFileItem } from "./MediaPickerDialog";

type AdminTab = "overview" | "seo" | "blogs" | "faqs" | "media" | "leads" | "seo-files";

export function AdminDashboardClient({
  adminUser,
  initialSeo,
  initialBlogs,
  initialFaqs,
  initialLeads,
}: {
  adminUser: string;
  initialSeo: SeoEntry[];
  initialBlogs: AdminBlogRecord[];
  initialFaqs: FaqItem[];
  initialLeads: LeadItem[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [toast, setToast] = useState<string>("");

  const [seoList, setSeoList] = useState<SeoEntry[]>(initialSeo);
  const [blogs, setBlogs] = useState<AdminBlogRecord[]>(initialBlogs);
  const [faqs, setFaqs] = useState<FaqItem[]>(initialFaqs);
  const [leads, setLeads] = useState<LeadItem[]>(initialLeads);
  const [mediaFiles, setMediaFiles] = useState<MediaFileItem[]>([]);
  const [mediaLoaded, setMediaLoaded] = useState(false);
  const [seoFilesConfig, setSeoFilesConfig] = useState<SeoFilesConfig | null>(null);
  const [robotsPreview, setRobotsPreview] = useState("");
  const [llmsPreview, setLlmsPreview] = useState("");
  const [savingSeoFiles, setSavingSeoFiles] = useState(false);

  // Filters
  const [seoSearch, setSeoSearch] = useState("");
  const [seoCat, setSeoCat] = useState<string>("all");
  const [blogSearch, setBlogSearch] = useState("");
  const [blogStatusFilter, setBlogStatusFilter] = useState<string>("all");
  const [faqSearch, setFaqSearch] = useState("");
  const [faqCat, setFaqCat] = useState<string>("all");
  const [mediaSearch, setMediaSearch] = useState("");

  // Editors
  const [editingSeo, setEditingSeo] = useState<{ entry: SeoEntry; isNew: boolean } | null>(null);
  const [editingBlog, setEditingBlog] = useState<{ blog: AdminBlogRecord; isNew: boolean } | null>(null);
  const [editingFaq, setEditingFaq] = useState<{ faq: FaqItem; isNew: boolean } | null>(null);
  const [mediaCallback, setMediaCallback] = useState<((url: string) => void) | null>(null);

  // Native delete confirmation dialog
  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? "" : curr)), 3500);
  }

  function askConfirm(title: string, message: string, onConfirm: () => Promise<void>) {
    setPendingDelete({ title, message, onConfirm });
    confirmDialogRef.current?.showModal();
  }

  async function loadMedia() {
    const res = await fetch("/api/admin/media");
    const data = (await res.json()) as { files?: MediaFileItem[] };
    setMediaFiles(data.files || []);
    setMediaLoaded(true);
  }

  async function loadSeoFiles() {
    const res = await fetch("/api/admin/seo-files");
    const data = (await res.json()) as {
      config?: SeoFilesConfig;
      robotsPreview?: string;
      llmsPreview?: string;
    };
    if (data.config) setSeoFilesConfig(data.config);
    if (data.robotsPreview !== undefined) setRobotsPreview(data.robotsPreview);
    if (data.llmsPreview !== undefined) setLlmsPreview(data.llmsPreview);
  }

  async function saveSeoFiles(nextCfg: SeoFilesConfig) {
    setSavingSeoFiles(true);
    try {
      const res = await fetch("/api/admin/seo-files", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextCfg),
      });
      const data = (await res.json()) as {
        config?: SeoFilesConfig;
        robotsPreview?: string;
        llmsPreview?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast(data.error || "Failed to save crawler files");
        return;
      }
      if (data.config) setSeoFilesConfig(data.config);
      if (data.robotsPreview !== undefined) setRobotsPreview(data.robotsPreview);
      if (data.llmsPreview !== undefined) setLlmsPreview(data.llmsPreview);
      showToast("Saved Robots & LLMs configuration to MySQL");
    } finally {
      setSavingSeoFiles(false);
    }
  }

  async function switchTab(tab: AdminTab) {
    setActiveTab(tab);
    if (tab === "media" && !mediaLoaded) {
      await loadMedia();
    }
    if (tab === "seo-files" && !seoFilesConfig) {
      await loadSeoFiles();
    }
  }

  // SEO Health Audit
  const seoAuditIssues = useMemo(() => {
    const issues: Array<{ route: string; issues: string[]; entry: SeoEntry }> = [];
    for (const entry of seoList) {
      const list: string[] = [];
      if (!entry.title) list.push("Missing title");
      else if (entry.title.length > 70) list.push(`Title long (${entry.title.length} chars)`);
      if (!entry.description) list.push("Missing description");
      else if (entry.description.length < 70) list.push(`Short description (${entry.description.length} chars)`);
      if (!entry.ogImage) list.push("Missing OG image");
      if (list.length > 0) issues.push({ route: entry.route, issues: list, entry });
    }
    return issues;
  }, [seoList]);

  const filteredSeo = useMemo(() => {
    const q = seoSearch.trim().toLowerCase();
    return seoList.filter((s) => {
      if (seoCat !== "all" && s.category !== seoCat) return false;
      if (!q) return true;
      return (
        s.route.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [seoList, seoSearch, seoCat]);

  const filteredBlogs = useMemo(() => {
    const q = blogSearch.trim().toLowerCase();
    return blogs.filter((b) => {
      if (blogStatusFilter !== "all" && b.status !== blogStatusFilter) return false;
      if (!q) return true;
      return b.title.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q) || b.category.toLowerCase().includes(q);
    });
  }, [blogs, blogSearch, blogStatusFilter]);

  const faqCategories = useMemo(() => {
    return ["all", ...Array.from(new Set(faqs.map((f) => f.category)))];
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    return faqs.filter((f) => {
      if (faqCat !== "all" && f.category !== faqCat) return false;
      if (!q) return true;
      return f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
    });
  }, [faqs, faqSearch, faqCat]);

  const filteredMedia = useMemo(() => {
    const q = mediaSearch.trim().toLowerCase();
    return mediaFiles.filter((m) => !q || m.url.toLowerCase().includes(q) || m.name.toLowerCase().includes(q));
  }, [mediaFiles, mediaSearch]);

  // API Mutations
  async function handleSaveSeo(entry: SeoEntry) {
    const res = await fetch("/api/admin/seo", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
    const data = (await res.json()) as { entry?: SeoEntry; error?: string };
    if (!res.ok || !data.entry) {
      showToast(data.error || "Failed to save SEO");
      return;
    }
    setSeoList((prev) => {
      const idx = prev.findIndex((x) => x.route === data.entry!.route);
      if (idx >= 0) return prev.map((x, i) => (i === idx ? data.entry! : x));
      return [data.entry!, ...prev];
    });
    showToast(`Saved SEO for ${data.entry.route}`);
  }

  async function handleSaveBlog(payload: Parameters<typeof BlogEditorDialog>[0]["onSave"] extends (p: infer P) => Promise<void> ? P : never) {
    const res = await fetch("/api/admin/blogs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { blog?: AdminBlogRecord; error?: string };
    if (!res.ok || !data.blog) {
      showToast(data.error || "Failed to save blog post");
      return;
    }
    // Refresh blogs and SEO list
    const [bRes, sRes] = await Promise.all([fetch("/api/admin/blogs"), fetch("/api/admin/seo")]);
    const bJson = (await bRes.json()) as { blogs?: AdminBlogRecord[] };
    const sJson = (await sRes.json()) as { entries?: SeoEntry[] };
    if (bJson.blogs) setBlogs(bJson.blogs);
    if (sJson.entries) setSeoList(sJson.entries);
    showToast(`Saved blog: ${data.blog.title}`);
  }

  async function handleSaveFaq(item: Partial<FaqItem>) {
    const res = await fetch("/api/admin/faqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    const data = (await res.json()) as { faqs?: FaqItem[]; error?: string };
    if (!res.ok || !data.faqs) {
      showToast(data.error || "Failed to save FAQ");
      return;
    }
    setFaqs(data.faqs);
    showToast("FAQ saved & FAQPage schema updated");
  }

  async function handleMoveFaq(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= faqs.length) return;
    const copy = [...faqs];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const reordered = copy.map((f, i) => ({ ...f, order: i + 1 }));
    setFaqs(reordered);
    await fetch("/api/admin/faqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ faqs: reordered }),
    });
    showToast("FAQ order updated");
  }

  async function handleUploadMedia(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    const data = (await res.json()) as { file?: MediaFileItem; error?: string };
    if (res.ok && data.file) {
      setMediaFiles((prev) => [data.file!, ...prev]);
      showToast(`Uploaded ${data.file.name}`);
    } else {
      showToast(data.error || "Upload failed");
    }
    e.target.value = "";
  }

  async function handleLeadStatus(id: string, status: LeadItem["status"]) {
    const res = await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = (await res.json()) as { leads?: LeadItem[] };
    if (res.ok && data.leads) {
      setLeads(data.leads);
      showToast("Lead status updated");
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  }

  const publishedBlogsCount = blogs.filter((b) => b.status === "published").length;
  const activeFaqsCount = faqs.filter((f) => f.published).length;
  const newLeadsCount = leads.filter((l) => l.status === "new").length;

  return (
    <div className="adm-shell">
      {/* Sidebar */}
      <aside className="adm-sidebar">
        <div>
          <div className="adm-brand">
            <div className="adm-brand-badge">GA</div>
            <div>
              <h2 className="adm-brand-title">Green Apple CMS</h2>
              <span className="adm-brand-sub">Signed in as {adminUser}</span>
            </div>
          </div>

          <nav className="adm-nav" aria-label="Admin sections">
            <button
              type="button"
              className={`adm-nav-btn ${activeTab === "overview" ? "active" : ""}`}
              onClick={() => void switchTab("overview")}
            >
              <span className="adm-nav-left"><LayoutDashboard size={17} /> Overview</span>
            </button>
            <button
              type="button"
              className={`adm-nav-btn ${activeTab === "seo" ? "active" : ""}`}
              onClick={() => void switchTab("seo")}
            >
              <span className="adm-nav-left"><Globe size={17} /> Dynamic SEO</span>
              <span className="adm-nav-count">{seoList.length}</span>
            </button>
            <button
              type="button"
              className={`adm-nav-btn ${activeTab === "blogs" ? "active" : ""}`}
              onClick={() => void switchTab("blogs")}
            >
              <span className="adm-nav-left"><FileText size={17} /> Blogs</span>
              <span className="adm-nav-count">{blogs.length}</span>
            </button>
            <button
              type="button"
              className={`adm-nav-btn ${activeTab === "faqs" ? "active" : ""}`}
              onClick={() => void switchTab("faqs")}
            >
              <span className="adm-nav-left"><HelpCircle size={17} /> FAQs</span>
              <span className="adm-nav-count">{faqs.length}</span>
            </button>
            <button
              type="button"
              className={`adm-nav-btn ${activeTab === "media" ? "active" : ""}`}
              onClick={() => void switchTab("media")}
            >
              <span className="adm-nav-left"><ImageIcon size={17} /> Media Library</span>
            </button>
            <button
              type="button"
              className={`adm-nav-btn ${activeTab === "leads" ? "active" : ""}`}
              onClick={() => void switchTab("leads")}
            >
              <span className="adm-nav-left"><Inbox size={17} /> Quote Leads</span>
              {newLeadsCount > 0 && <span className="adm-nav-count">{newLeadsCount}</span>}
            </button>
            <button
              type="button"
              className={`adm-nav-btn ${activeTab === "seo-files" ? "active" : ""}`}
              onClick={() => void switchTab("seo-files")}
            >
              <span className="adm-nav-left"><Bot size={17} /> Sitemap, Robots &amp; LLMs</span>
            </button>
          </nav>
        </div>

        <div className="adm-sidebar-footer">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="adm-nav-btn"
            style={{ textDecoration: "none" }}
          >
            <span className="adm-nav-left"><ExternalLink size={16} /> View Live Website</span>
          </a>
          <button type="button" className="adm-nav-btn" onClick={handleLogout}>
            <span className="adm-nav-left"><LogOut size={16} /> Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="adm-main">
        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <>
            <div className="adm-topbar">
              <div>
                <h1 className="adm-page-title">CMS Overview</h1>
                <p className="adm-page-sub">
                  Manage dynamic Next.js SEO metadata, blog articles, FAQs, and incoming quote requests.
                </p>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="adm-btn adm-btn-primary"
                  onClick={() => {
                    setActiveTab("blogs");
                    setEditingBlog({
                      isNew: true,
                      blog: {
                        id: "",
                        slug: "",
                        title: "",
                        category: "Moving Tips",
                        author: "Moving Coordinator",
                        publishedAt: new Date().toISOString().slice(0, 10),
                        readTime: "4 min read",
                        excerpt: "",
                        featuredImage: "/assets/images/about-canada-boxes.png",
                        contentHtml: "<h2>Introduction</h2>\n<p>Write your moving guide here...</p>",
                        faqs: [],
                        status: "published",
                        updatedAt: "",
                      },
                    });
                  }}
                >
                  <Plus size={16} /> New Blog Post
                </button>
                <button
                  type="button"
                  className="adm-btn"
                  onClick={() => {
                    setActiveTab("faqs");
                    setEditingFaq({
                      isNew: true,
                      faq: {
                        id: "",
                        question: "",
                        answer: "",
                        category: "General Moving",
                        order: faqs.length + 1,
                        published: true,
                        updatedAt: "",
                      },
                    });
                  }}
                >
                  <Plus size={16} /> New FAQ
                </button>
              </div>
            </div>

            <div className="adm-kpi-grid">
              <div className="adm-card">
                <div className="adm-kpi-label">SEO-Managed Routes</div>
                <div className="adm-kpi-value">{seoList.length}</div>
                <div className="adm-kpi-foot">
                  {seoList.filter((s) => s.inSitemap).length} indexed in /sitemap.xml
                </div>
              </div>
              <div className="adm-card">
                <div className="adm-kpi-label">Blog Articles</div>
                <div className="adm-kpi-value">{publishedBlogsCount}</div>
                <div className="adm-kpi-foot">
                  {blogs.length - publishedBlogsCount} drafts &bull; Live on /blog
                </div>
              </div>
              <div className="adm-card">
                <div className="adm-kpi-label">Active FAQs</div>
                <div className="adm-kpi-value">{activeFaqsCount}</div>
                <div className="adm-kpi-foot">Auto-synced FAQPage JSON-LD</div>
              </div>
              <div className="adm-card">
                <div className="adm-kpi-label">Quote Leads</div>
                <div className="adm-kpi-value">{leads.length}</div>
                <div className="adm-kpi-foot">{newLeadsCount} awaiting follow-up</div>
              </div>
            </div>

            <div className="adm-grid-2">
              <div className="adm-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.15rem", margin: 0 }}>
                    SEO Health Audit
                  </h2>
                  <span className={`adm-badge ${seoAuditIssues.length === 0 ? "adm-badge-green" : "adm-badge-amber"}`}>
                    {seoAuditIssues.length === 0 ? (
                      <>
                        <CheckCircle2 size={13} /> All Clean
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={13} /> {seoAuditIssues.length} Suggestions
                      </>
                    )}
                  </span>
                </div>

                {seoAuditIssues.length === 0 ? (
                  <p style={{ color: "#64748b", fontSize: "0.9rem" }}>
                    Every route has a healthy meta title, description, and OpenGraph image.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 320, overflowY: "auto" }}>
                    {seoAuditIssues.slice(0, 12).map((item) => (
                      <div
                        key={item.route}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                          padding: "10px 12px",
                          borderRadius: 10,
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: "0.86rem", color: "#0f172a" }}>{item.route}</div>
                          <div style={{ fontSize: "0.76rem", color: "#b45309" }}>{item.issues.join(" · ")}</div>
                        </div>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          onClick={() => setEditingSeo({ entry: item.entry, isNew: false })}
                        >
                          Fix SEO
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="adm-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.15rem", margin: 0 }}>
                    Recent Blog Posts
                  </h2>
                  <button type="button" className="adm-btn adm-btn-sm" onClick={() => void switchTab("blogs")}>
                    View All
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {blogs.slice(0, 5).map((b) => (
                    <div
                      key={b.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 12,
                        padding: "8px 10px",
                        borderRadius: 10,
                        border: "1px solid #f1f5f9",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <img
                          src={b.featuredImage || "/assets/images/about-canada-boxes.png"}
                          alt=""
                          style={{ width: 40, height: 32, borderRadius: 6, objectFit: "cover", flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: "0.86rem",
                              fontWeight: 600,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {b.title}
                          </div>
                          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                            {b.publishedAt} &bull; {b.status}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        onClick={() => setEditingBlog({ blog: b, isNew: false })}
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* SEO MANAGER */}
        {activeTab === "seo" && (
          <>
            <div className="adm-topbar">
              <div>
                <h1 className="adm-page-title">Dynamic SEO Manager</h1>
                <p className="adm-page-sub">
                  Edit meta titles, descriptions, canonicals, OpenGraph cards, and JSON-LD across all {seoList.length} pages.
                </p>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() =>
                  setEditingSeo({
                    isNew: true,
                    entry: {
                      route: "/",
                      category: "other",
                      title: "",
                      description: "",
                      keywords: "",
                      robots: "index, follow",
                      canonical: `${typeof window !== "undefined" ? window.location.origin : ""}/`,
                      ogTitle: "",
                      ogDescription: "",
                      ogImage: "/assets/images/logo.png",
                      ogType: "website",
                      twitterCard: "summary_large_image",
                      twitterTitle: "",
                      twitterDescription: "",
                      twitterImage: "/assets/images/logo.png",
                      jsonLd: [],
                      inSitemap: true,
                      priority: "0.8",
                      updatedAt: new Date().toISOString(),
                    },
                  })
                }
              >
                <Plus size={16} /> Add Route SEO
              </button>
            </div>

            <div className="adm-toolbar">
              <div style={{ position: "relative", flex: "1 1 280px", maxWidth: 380 }}>
                <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
                <input
                  type="search"
                  className="adm-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search route, title, description..."
                  value={seoSearch}
                  onChange={(e) => setSeoSearch(e.target.value)}
                />
              </div>

              <div className="adm-filters">
                {["all", "core", "service", "location", "blog", "other"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`adm-pill ${seoCat === cat ? "active" : ""}`}
                    onClick={() => setSeoCat(cat)}
                  >
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="adm-table-wrap" tabIndex={0} role="region" aria-label="SEO entries table">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Category</th>
                    <th>Meta Title</th>
                    <th>Robots / Sitemap</th>
                    <th>Schemas</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSeo.map((s) => (
                    <tr key={s.route}>
                      <td>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{s.route}</div>
                        <a
                          href={s.route}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: "0.74rem", color: "#00a859", textDecoration: "none" }}
                        >
                          Open live &nearr;
                        </a>
                      </td>
                      <td>
                        <span className="adm-badge adm-badge-slate">{s.category}</span>
                      </td>
                      <td style={{ maxWidth: 340 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.84rem" }}>{s.title || "—"}</div>
                        <div
                          style={{
                            fontSize: "0.75rem",
                            color: "#64748b",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {s.description || "No description"}
                        </div>
                      </td>
                      <td>
                        <span className={`adm-badge ${s.inSitemap ? "adm-badge-green" : "adm-badge-amber"}`}>
                          {s.robots || "index, follow"}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: "0.78rem", color: "#475569" }}>
                          {(s.jsonLd || []).length} block(s)
                        </span>
                      </td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          onClick={() => setEditingSeo({ entry: s, isNew: false })}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* BLOG MANAGER */}
        {activeTab === "blogs" && (
          <>
            <div className="adm-topbar">
              <div>
                <h1 className="adm-page-title">Blog Posts</h1>
                <p className="adm-page-sub">
                  Create, edit, publish, or draft blog articles with synced SEO and article FAQs.
                </p>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() =>
                  setEditingBlog({
                    isNew: true,
                    blog: {
                      id: "",
                      slug: "",
                      title: "",
                      category: "Moving Tips",
                      author: "Moving Coordinator",
                      publishedAt: new Date().toISOString().slice(0, 10),
                      readTime: "4 min read",
                      excerpt: "",
                      featuredImage: "/assets/images/about-canada-boxes.png",
                      contentHtml: "<h2>Overview</h2>\n<p>Start writing your article...</p>",
                      faqs: [],
                      status: "published",
                      updatedAt: "",
                    },
                  })
                }
              >
                <Plus size={16} /> New Blog Post
              </button>
            </div>

            <div className="adm-toolbar">
              <div style={{ position: "relative", flex: "1 1 280px", maxWidth: 380 }}>
                <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
                <input
                  type="search"
                  className="adm-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search blog posts..."
                  value={blogSearch}
                  onChange={(e) => setBlogSearch(e.target.value)}
                />
              </div>

              <div className="adm-filters">
                {["all", "published", "draft"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`adm-pill ${blogStatusFilter === st ? "active" : ""}`}
                    onClick={() => setBlogStatusFilter(st)}
                  >
                    {st.charAt(0).toUpperCase() + st.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="adm-table-wrap" tabIndex={0} role="region" aria-label="Blog posts table">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Article</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Published</th>
                    <th>FAQs</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBlogs.map((b) => (
                    <tr key={b.id}>
                      <td style={{ maxWidth: 420 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <img
                            src={b.featuredImage || "/assets/images/about-canada-boxes.png"}
                            alt=""
                            style={{ width: 52, height: 38, borderRadius: 8, objectFit: "cover", flexShrink: 0 }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, color: "#0f172a" }}>{b.title}</div>
                            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>/{b.slug}/</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="adm-badge adm-badge-slate">{b.category}</span>
                      </td>
                      <td>
                        <span className={`adm-badge ${b.status === "published" ? "adm-badge-green" : "adm-badge-amber"}`}>
                          {b.status}
                        </span>
                      </td>
                      <td style={{ whiteSpace: "nowrap", color: "#475569" }}>{b.publishedAt}</td>
                      <td>{b.faqs?.length || 0}</td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <a
                            href={`/${b.slug}/`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="adm-btn adm-btn-sm"
                            aria-label={`View ${b.title}`}
                          >
                            <ExternalLink size={13} />
                          </a>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm"
                            onClick={() => setEditingBlog({ blog: b, isNew: false })}
                          >
                            <Pencil size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm adm-btn-danger"
                            onClick={() =>
                              askConfirm(
                                "Delete blog post?",
                                `This will permanently delete "${b.title}" and its SEO entry.`,
                                async () => {
                                  await fetch(`/api/admin/blogs?slug=${encodeURIComponent(b.slug)}`, { method: "DELETE" });
                                  setBlogs((prev) => prev.filter((x) => x.slug !== b.slug));
                                  setSeoList((prev) => prev.filter((x) => x.route !== `/${b.slug}`));
                                  showToast("Blog post deleted");
                                }
                              )
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* FAQS MANAGER */}
        {activeTab === "faqs" && (
          <>
            <div className="adm-topbar">
              <div>
                <h1 className="adm-page-title">FAQs Manager</h1>
                <p className="adm-page-sub">
                  Add, reorder, categorize, or edit questions. Live on /faqs with auto-generated FAQPage JSON-LD.
                </p>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() =>
                  setEditingFaq({
                    isNew: true,
                    faq: {
                      id: "",
                      question: "",
                      answer: "",
                      category: "General Moving",
                      order: faqs.length + 1,
                      published: true,
                      updatedAt: "",
                    },
                  })
                }
              >
                <Plus size={16} /> New FAQ
              </button>
            </div>

            <div className="adm-toolbar">
              <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 360 }}>
                <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
                <input
                  type="search"
                  className="adm-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search FAQs..."
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                />
              </div>

              <div className="adm-filters">
                {faqCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`adm-pill ${faqCat === cat ? "active" : ""}`}
                    onClick={() => setFaqCat(cat)}
                  >
                    {cat === "all" ? "All Categories" : cat}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {filteredFaqs.map((faq) => {
                const realIdx = faqs.findIndex((f) => f.id === faq.id);
                return (
                  <div
                    key={faq.id}
                    className="adm-card"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 16,
                      padding: "16px 20px",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                        <span className="adm-badge adm-badge-slate">#{faq.order}</span>
                        <span className="adm-badge adm-badge-green">{faq.category}</span>
                        {!faq.published && <span className="adm-badge adm-badge-amber">Hidden</span>}
                      </div>
                      <h3 style={{ margin: "0 0 6px", fontSize: "1rem", color: "#0f172a" }}>{faq.question}</h3>
                      <p style={{ margin: 0, fontSize: "0.86rem", color: "#475569", lineHeight: 1.55 }}>{faq.answer}</p>
                    </div>

                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        disabled={realIdx <= 0}
                        onClick={() => void handleMoveFaq(realIdx, -1)}
                        aria-label="Move FAQ up"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        disabled={realIdx >= faqs.length - 1}
                        onClick={() => void handleMoveFaq(realIdx, 1)}
                        aria-label="Move FAQ down"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        onClick={() => setEditingFaq({ faq, isNew: false })}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm adm-btn-danger"
                        onClick={() =>
                          askConfirm(
                            "Delete FAQ?",
                            `Remove "${faq.question}" from /faqs and FAQPage schema?`,
                            async () => {
                              const res = await fetch(`/api/admin/faqs?id=${encodeURIComponent(faq.id)}`, { method: "DELETE" });
                              const data = (await res.json()) as { faqs?: FaqItem[] };
                              if (data.faqs) setFaqs(data.faqs);
                              showToast("FAQ deleted");
                            }
                          )
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* MEDIA LIBRARY */}
        {activeTab === "media" && (
          <>
            <div className="adm-topbar">
              <div>
                <h1 className="adm-page-title">Media Library</h1>
                <p className="adm-page-sub">
                  Browse existing assets under /assets/images/ or upload new images for blogs and SEO OpenGraph cards.
                </p>
              </div>
              <label className="adm-btn adm-btn-primary" style={{ cursor: "pointer" }}>
                <Upload size={16} /> Upload Image
                <input type="file" accept="image/*" onChange={handleUploadMedia} hidden />
              </label>
            </div>

            <div className="adm-toolbar">
              <input
                type="search"
                className="adm-input"
                style={{ maxWidth: 380 }}
                placeholder="Search media files..."
                value={mediaSearch}
                onChange={(e) => setMediaSearch(e.target.value)}
              />
              <span style={{ fontSize: "0.84rem", color: "#64748b" }}>{filteredMedia.length} images</span>
            </div>

            <div className="adm-media-grid">
              {filteredMedia.map((m) => (
                <div key={m.url} className="adm-media-card">
                  <img src={m.url} alt={m.name} className="adm-media-thumb" loading="lazy" />
                  <div style={{ padding: 10 }}>
                    <div
                      style={{
                        fontSize: "0.76rem",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                      title={m.url}
                    >
                      {m.name}
                    </div>
                    <div style={{ fontSize: "0.68rem", color: "#64748b", marginBottom: 8 }}>
                      {(m.size / 1024).toFixed(0)} KB &bull; {m.folder}
                    </div>
                    <button
                      type="button"
                      className="adm-btn adm-btn-sm"
                      style={{ width: "100%" }}
                      onClick={() => {
                        void navigator.clipboard?.writeText(m.url);
                        showToast(`Copied ${m.url}`);
                      }}
                    >
                      <Copy size={12} /> Copy Path
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* QUOTE LEADS */}
        {activeTab === "leads" && (
          <>
            <div className="adm-topbar">
              <div>
                <h1 className="adm-page-title">Quote &amp; Contact Leads</h1>
                <p className="adm-page-sub">
                  Submissions captured from Contact Us, Get a Free Quote, and Blog Sidebar forms.
                </p>
              </div>
            </div>

            {leads.length === 0 ? (
              <div className="adm-card" style={{ textAlign: "center", padding: "48px 20px", color: "#64748b" }}>
                No quote submissions yet. Test submitting a form on /contact-us, /get-a-free-quote, or any blog post!
              </div>
            ) : (
              <div className="adm-table-wrap" tabIndex={0} role="region" aria-label="Quote leads table">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Contact</th>
                      <th>Route / Move</th>
                      <th>Details</th>
                      <th>Source</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.map((l) => (
                      <tr key={l.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{l.name}</div>
                          <div style={{ fontSize: "0.78rem", color: "#475569" }}>{l.phone}</div>
                          <div style={{ fontSize: "0.76rem", color: "#64748b" }}>{l.email}</div>
                        </td>
                        <td>
                          <div style={{ fontSize: "0.84rem" }}>
                            {l.moveFrom || "—"} &rarr; {l.moveTo || "—"}
                          </div>
                          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                            {l.moveDate || "No date"} {l.moveSize ? `• ${l.moveSize}` : ""}
                          </div>
                        </td>
                        <td style={{ maxWidth: 280 }}>
                          <div style={{ fontSize: "0.82rem", color: "#334155" }}>{l.message || "—"}</div>
                        </td>
                        <td>
                          <span className="adm-badge adm-badge-slate">{l.source}</span>
                        </td>
                        <td>
                          <select
                            className="adm-select"
                            style={{ padding: "5px 8px", fontSize: "0.8rem", width: "auto" }}
                            value={l.status}
                            onChange={(e) => void handleLeadStatus(l.id, e.target.value as LeadItem["status"])}
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="quoted">Quoted</option>
                            <option value="archived">Archived</option>
                          </select>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm adm-btn-danger"
                            onClick={() =>
                              askConfirm("Delete lead?", `Remove inquiry from ${l.name}?`, async () => {
                                const res = await fetch(`/api/admin/leads?id=${encodeURIComponent(l.id)}`, { method: "DELETE" });
                                const data = (await res.json()) as { leads?: LeadItem[] };
                                if (data.leads) setLeads(data.leads);
                                showToast("Lead removed");
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* SITEMAP, ROBOTS & LLMS */}
        {activeTab === "seo-files" && (
          <>
            <div className="adm-topbar">
              <div>
                <h1 className="adm-page-title">Sitemap, Robots.txt &amp; LLMs.txt</h1>
                <p className="adm-page-sub">
                  Manage search engine &amp; AI crawler discovery endpoints backed by MySQL.
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <a href="/sitemap" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-sm">
                  /sitemap <ExternalLink size={12} />
                </a>
                <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-sm">
                  /sitemap.xml <ExternalLink size={12} />
                </a>
                <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-sm">
                  /robots.txt <ExternalLink size={12} />
                </a>
                <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-sm">
                  /llms.txt <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {!seoFilesConfig ? (
              <div className="adm-card">Loading crawler configuration...</div>
            ) : (
              <div className="adm-grid-2">
                {/* robots.txt */}
                <div className="adm-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.15rem", margin: 0 }}>
                      robots.txt Policy
                    </h2>
                    <span className="adm-badge adm-badge-green">
                      {seoFilesConfig.robotsTxtMode === "custom" ? "Custom" : "Auto-Generated"}
                    </span>
                  </div>

                  <div className="adm-field">
                    <label htmlFor="robots-mode" className="adm-label">Mode</label>
                    <select
                      id="robots-mode"
                      className="adm-select"
                      value={seoFilesConfig.robotsTxtMode}
                      onChange={(e) =>
                        setSeoFilesConfig({
                          ...seoFilesConfig,
                          robotsTxtMode: e.target.value as "auto" | "custom",
                          customRobotsTxt: seoFilesConfig.customRobotsTxt || robotsPreview,
                        })
                      }
                    >
                      <option value="auto">Auto-Generated (Recommended)</option>
                      <option value="custom">Custom robots.txt</option>
                    </select>
                  </div>

                  {seoFilesConfig.robotsTxtMode === "custom" ? (
                    <div className="adm-field">
                      <label htmlFor="robots-custom" className="adm-label">Custom robots.txt Content</label>
                      <textarea
                        id="robots-custom"
                        rows={10}
                        className="adm-textarea"
                        style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.84rem" }}
                        value={seoFilesConfig.customRobotsTxt}
                        onChange={(e) =>
                          setSeoFilesConfig({ ...seoFilesConfig, customRobotsTxt: e.target.value })
                        }
                      />
                    </div>
                  ) : (
                    <div className="adm-field">
                      <div className="adm-label">Live Preview (/robots.txt)</div>
                      <pre
                        style={{
                          background: "#0d1f1a",
                          color: "#e2e8f0",
                          padding: 14,
                          borderRadius: 10,
                          fontSize: "0.82rem",
                          overflowX: "auto",
                          margin: 0,
                        }}
                      >
                        {robotsPreview}
                      </pre>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={savingSeoFiles}
                    className="adm-btn adm-btn-primary"
                    onClick={() => void saveSeoFiles(seoFilesConfig)}
                  >
                    <Check size={15} /> {savingSeoFiles ? "Saving..." : "Save robots.txt Settings"}
                  </button>
                </div>

                {/* llms.txt */}
                <div className="adm-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.15rem", margin: 0 }}>
                      llms.txt AI Directory
                    </h2>
                    <span className="adm-badge adm-badge-green">
                      {seoFilesConfig.llmsTxtMode === "custom" ? "Custom" : "Dynamic from MySQL"}
                    </span>
                  </div>

                  <div className="adm-field">
                    <label htmlFor="llms-mode" className="adm-label">Mode</label>
                    <select
                      id="llms-mode"
                      className="adm-select"
                      value={seoFilesConfig.llmsTxtMode}
                      onChange={(e) =>
                        setSeoFilesConfig({
                          ...seoFilesConfig,
                          llmsTxtMode: e.target.value as "auto" | "custom",
                          customLlmsTxt: seoFilesConfig.customLlmsTxt || llmsPreview,
                        })
                      }
                    >
                      <option value="auto">Auto-Generated from MySQL (Recommended)</option>
                      <option value="custom">Custom llms.txt Markdown</option>
                    </select>
                  </div>

                  {seoFilesConfig.llmsTxtMode === "auto" ? (
                    <>
                      <div className="adm-field">
                        <label htmlFor="llms-intro" className="adm-label">Company Summary Intro</label>
                        <textarea
                          id="llms-intro"
                          rows={3}
                          className="adm-textarea"
                          value={seoFilesConfig.llmsIntro}
                          onChange={(e) =>
                            setSeoFilesConfig({ ...seoFilesConfig, llmsIntro: e.target.value })
                          }
                        />
                      </div>
                      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 14 }}>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.85rem" }}>
                          <input
                            type="checkbox"
                            checked={seoFilesConfig.includeBlogsInLlms}
                            onChange={(e) =>
                              setSeoFilesConfig({ ...seoFilesConfig, includeBlogsInLlms: e.target.checked })
                            }
                          />
                          Include Published Blogs
                        </label>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.85rem" }}>
                          <input
                            type="checkbox"
                            checked={seoFilesConfig.includeFaqsInLlms}
                            onChange={(e) =>
                              setSeoFilesConfig({ ...seoFilesConfig, includeFaqsInLlms: e.target.checked })
                            }
                          />
                          Include Active FAQs
                        </label>
                      </div>
                      <div className="adm-field">
                        <div className="adm-label">Live Preview (/llms.txt)</div>
                        <pre
                          style={{
                            background: "#0d1f1a",
                            color: "#e2e8f0",
                            padding: 14,
                            borderRadius: 10,
                            fontSize: "0.78rem",
                            maxHeight: 230,
                            overflow: "auto",
                            whiteSpace: "pre-wrap",
                            margin: 0,
                          }}
                        >
                          {llmsPreview}
                        </pre>
                      </div>
                    </>
                  ) : (
                    <div className="adm-field">
                      <label htmlFor="llms-custom" className="adm-label">Custom llms.txt Markdown</label>
                      <textarea
                        id="llms-custom"
                        rows={12}
                        className="adm-textarea"
                        style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.82rem" }}
                        value={seoFilesConfig.customLlmsTxt}
                        onChange={(e) =>
                          setSeoFilesConfig({ ...seoFilesConfig, customLlmsTxt: e.target.value })
                        }
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={savingSeoFiles}
                    className="adm-btn adm-btn-primary"
                    onClick={() => void saveSeoFiles(seoFilesConfig)}
                  >
                    <Check size={15} /> {savingSeoFiles ? "Saving..." : "Save llms.txt Settings"}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Dialogs */}
      <SeoEditorDialog
        entry={editingSeo?.entry ?? null}
        isNew={editingSeo?.isNew ?? false}
        onClose={() => setEditingSeo(null)}
        onSave={handleSaveSeo}
        onPickImage={(cb) => setMediaCallback(() => cb)}
      />

      <BlogEditorDialog
        blog={editingBlog?.blog ?? null}
        isNew={editingBlog?.isNew ?? false}
        onClose={() => setEditingBlog(null)}
        onSave={handleSaveBlog}
        onPickImage={(cb) => setMediaCallback(() => cb)}
      />

      <FaqEditorDialog
        faq={editingFaq?.faq ?? null}
        isNew={editingFaq?.isNew ?? false}
        onClose={() => setEditingFaq(null)}
        onSave={handleSaveFaq}
      />

      <MediaPickerDialog
        open={Boolean(mediaCallback)}
        onClose={() => setMediaCallback(null)}
        onSelect={(url) => {
          if (mediaCallback) mediaCallback(url);
        }}
      />

      {/* Native <dialog> Confirmation Modal */}
      <dialog
        ref={confirmDialogRef}
        className="adm-dialog adm-dialog-sm"
        aria-labelledby="confirm-del-title"
        onClose={() => setPendingDelete(null)}
      >
        <div className="adm-dialog-head">
          <h2 id="confirm-del-title" className="adm-dialog-title">
            {pendingDelete?.title || "Confirm Action"}
          </h2>
        </div>
        <div className="adm-dialog-body">
          <p style={{ margin: 0, color: "#475569", lineHeight: 1.55 }}>{pendingDelete?.message}</p>
        </div>
        <div className="adm-dialog-foot">
          <button
            type="button"
            className="adm-btn"
            autoFocus
            onClick={() => confirmDialogRef.current?.close()}
          >
            Cancel
          </button>
          <button
            type="button"
            className="adm-btn adm-btn-danger"
            onClick={async () => {
              const fn = pendingDelete?.onConfirm;
              confirmDialogRef.current?.close();
              if (fn) await fn();
            }}
          >
            Delete
          </button>
        </div>
      </dialog>

      {toast && (
        <div className="adm-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} color="#34d399" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
