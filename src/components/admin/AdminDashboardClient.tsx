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
  Code2,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { BlogViewConfig, FaqItem, GlobalScriptsConfig, LeadItem, SeoEntry, SeoFilesConfig, SiteThemeConfig } from "@/lib/cms";
import { SeoEditorDialog } from "./SeoEditorDialog";
import { BlogEditorDialog, type AdminBlogRecord } from "./BlogEditorDialog";
import { FaqEditorDialog } from "./FaqEditorDialog";
import { MediaPickerDialog, type MediaFileItem } from "./MediaPickerDialog";
import { Pagination } from "../Pagination";

type AdminTab = "overview" | "seo" | "blogs" | "faqs" | "media" | "leads" | "seo-files";

export function AdminDashboardClient({
  adminUser,
  initialSeo,
  initialBlogs,
  initialFaqs,
  initialLeads,
  initialBlogViewConfig,
  initialGlobalScripts,
  initialSiteTheme,
}: {
  adminUser: string;
  initialSeo: SeoEntry[];
  initialBlogs: AdminBlogRecord[];
  initialFaqs: FaqItem[];
  initialLeads: LeadItem[];
  initialBlogViewConfig?: BlogViewConfig;
  initialGlobalScripts?: GlobalScriptsConfig;
  initialSiteTheme?: SiteThemeConfig;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [toast, setToast] = useState<string>("");

  const [seoList, setSeoList] = useState<SeoEntry[]>(initialSeo);
  const [blogs, setBlogs] = useState<AdminBlogRecord[]>(initialBlogs);
  const [blogViewConfig, setBlogViewConfig] = useState<BlogViewConfig>(
    initialBlogViewConfig ?? { countViews: true, showViewsOnPage: true }
  );
  const [savingBlogViewCfg, setSavingBlogViewCfg] = useState(false);
  const [globalScripts, setGlobalScripts] = useState<GlobalScriptsConfig>(
    initialGlobalScripts ?? {
      headerEnabled: false,
      headerScript: "",
      footerEnabled: false,
      footerScript: "",
    }
  );
  const [showGlobalScriptsPanel, setShowGlobalScriptsPanel] = useState(false);
  const [savingGlobalScripts, setSavingGlobalScripts] = useState(false);
  const [siteTheme, setSiteTheme] = useState<SiteThemeConfig>(
    initialSiteTheme ?? {
      theme: "christmas",
      snowfall: true,
      lightsGarland: true,
      bannerEnabled: true,
      bannerText:
        "Merry Christmas from Green Apple Movers! 24/7 Holiday Moving & Stress-Free Dispatch Across Regina & Canada.",
    }
  );
  const [savingSiteTheme, setSavingSiteTheme] = useState(false);
  const [faqs, setFaqs] = useState<FaqItem[]>(initialFaqs);
  const [leads, setLeads] = useState<LeadItem[]>(initialLeads);
  const [mediaFiles, setMediaFiles] = useState<MediaFileItem[]>([]);
  const [mediaLoaded, setMediaLoaded] = useState(false);
  const [seoFilesConfig, setSeoFilesConfig] = useState<SeoFilesConfig | null>(null);
  const [robotsPreview, setRobotsPreview] = useState("");
  const [llmsPreview, setLlmsPreview] = useState("");
  const [savingSeoFiles, setSavingSeoFiles] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState<{
    configured: boolean;
    host: string;
    port: number;
    to: string;
    recipients?: { to: string[]; cc: string[]; bcc: string[]; autoReply: boolean };
  } | null>(null);
  const [recipTo, setRecipTo] = useState("");
  const [recipCc, setRecipCc] = useState("");
  const [recipBcc, setRecipBcc] = useState("");
  const [recipAutoReply, setRecipAutoReply] = useState(true);
  const [savingRecips, setSavingRecips] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [turnstileStatus, setTurnstileStatus] = useState<{
    enabled: boolean;
    active: boolean;
    siteKey: string;
    hasSecretKey: boolean;
    theme: "light" | "dark" | "auto";
    protectAdminLogin: boolean;
  } | null>(null);
  const [tsEnabled, setTsEnabled] = useState(true);
  const [tsSiteKey, setTsSiteKey] = useState("");
  const [tsSecretKey, setTsSecretKey] = useState("");
  const [tsTheme, setTsTheme] = useState<"light" | "dark" | "auto">("light");
  const [tsProtectAdmin, setTsProtectAdmin] = useState(false);
  const [savingTurnstile, setSavingTurnstile] = useState(false);

  // Filters
  const [seoSearch, setSeoSearch] = useState("");
  const [seoCat, setSeoCat] = useState<string>("all");
  const [blogSearch, setBlogSearch] = useState("");
  const [blogStatusFilter, setBlogStatusFilter] = useState<string>("all");
  const [faqSearch, setFaqSearch] = useState("");
  const [faqRouteFilter, setFaqRouteFilter] = useState<string>("all");
  const [faqCat, setFaqCat] = useState<string>("all");
  const [mediaSearch, setMediaSearch] = useState("");
  const [mediaFolderFilter, setMediaFolderFilter] = useState<string>("all");
  const [mediaUploadFolder, setMediaUploadFolder] = useState<"uploads" | "gallery" | "blog">("gallery");
  const [selectedMediaUrls, setSelectedMediaUrls] = useState<string[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Pagination state per listing tab
  const [seoPage, setSeoPage] = useState(1);
  const [seoPageSize, setSeoPageSize] = useState(15);
  const [blogPage, setBlogPage] = useState(1);
  const [blogPageSize, setBlogPageSize] = useState(10);
  const [faqPage, setFaqPage] = useState(1);
  const [faqPageSize, setFaqPageSize] = useState(15);
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(24);
  const [leadPage, setLeadPage] = useState(1);
  const [leadPageSize, setLeadPageSize] = useState(15);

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
    if (tab === "leads" && (!smtpStatus || !turnstileStatus)) {
      const [emailRes, tsRes] = await Promise.all([
        smtpStatus ? Promise.resolve(null) : fetch("/api/admin/email"),
        turnstileStatus ? Promise.resolve(null) : fetch("/api/admin/turnstile"),
      ]);
      if (emailRes) {
        const data = (await emailRes.json()) as {
          smtp?: {
            configured: boolean;
            host: string;
            port: number;
            to: string;
            recipients?: { to: string[]; cc: string[]; bcc: string[]; autoReply: boolean };
          };
        };
        if (data.smtp) {
          setSmtpStatus(data.smtp);
          if (data.smtp.recipients) {
            setRecipTo(data.smtp.recipients.to.join(", "));
            setRecipCc(data.smtp.recipients.cc.join(", "));
            setRecipBcc(data.smtp.recipients.bcc.join(", "));
            setRecipAutoReply(data.smtp.recipients.autoReply);
          }
        }
      }
      if (tsRes) {
        const tsData = (await tsRes.json()) as {
          turnstile?: {
            enabled: boolean;
            active: boolean;
            siteKey: string;
            hasSecretKey: boolean;
            theme: "light" | "dark" | "auto";
            protectAdminLogin: boolean;
          };
        };
        if (tsData.turnstile) {
          setTurnstileStatus(tsData.turnstile);
          setTsEnabled(tsData.turnstile.enabled);
          setTsSiteKey(tsData.turnstile.siteKey);
          setTsTheme(tsData.turnstile.theme);
          setTsProtectAdmin(tsData.turnstile.protectAdminLogin);
        }
      }
    }
  }

  async function handleSaveRecipients(e: React.FormEvent) {
    e.preventDefault();
    setSavingRecips(true);
    try {
      const res = await fetch("/api/admin/email", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipTo,
          cc: recipCc,
          bcc: recipBcc,
          autoReply: recipAutoReply,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        smtp?: {
          configured: boolean;
          host: string;
          port: number;
          to: string;
          recipients?: { to: string[]; cc: string[]; bcc: string[]; autoReply: boolean };
        };
      };
      if (!res.ok || !data.ok) {
        showToast(data.message || "Failed to save email recipients");
        return;
      }
      if (data.smtp) {
        setSmtpStatus(data.smtp);
        if (data.smtp.recipients) {
          setRecipTo(data.smtp.recipients.to.join(", "));
          setRecipCc(data.smtp.recipients.cc.join(", "));
          setRecipBcc(data.smtp.recipients.bcc.join(", "));
          setRecipAutoReply(data.smtp.recipients.autoReply);
        }
      }
      showToast("Saved email notification recipients");
    } finally {
      setSavingRecips(false);
    }
  }

  async function handleSaveTurnstile(e: React.FormEvent) {
    e.preventDefault();
    setSavingTurnstile(true);
    try {
      const res = await fetch("/api/admin/turnstile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: tsEnabled,
          siteKey: tsSiteKey,
          ...(tsSecretKey.trim() ? { secretKey: tsSecretKey.trim() } : {}),
          theme: tsTheme,
          protectAdminLogin: tsProtectAdmin,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        turnstile?: {
          enabled: boolean;
          active: boolean;
          siteKey: string;
          hasSecretKey: boolean;
          theme: "light" | "dark" | "auto";
          protectAdminLogin: boolean;
        };
      };
      if (!res.ok || !data.turnstile) {
        showToast(data.error || "Failed to save Turnstile settings");
        return;
      }
      setTurnstileStatus(data.turnstile);
      setTsEnabled(data.turnstile.enabled);
      setTsSiteKey(data.turnstile.siteKey);
      setTsSecretKey("");
      setTsTheme(data.turnstile.theme);
      setTsProtectAdmin(data.turnstile.protectAdminLogin);
      showToast(
        data.turnstile.active
          ? "Cloudflare Turnstile enabled & active on quote forms"
          : "Saved Cloudflare Turnstile settings"
      );
    } finally {
      setSavingTurnstile(false);
    }
  }

  async function handleSendTestEmail() {
    setTestingEmail(true);
    try {
      const res = await fetch("/api/admin/email", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      showToast(data.message || (data.ok ? "Test email sent!" : "SMTP test failed"));
    } finally {
      setTestingEmail(false);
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

  const nonBlogRoutes = useMemo(() => {
    return seoList
      .filter((s) => s.category !== "blog" && s.route !== "/business-relocation" && s.route !== "/furniture-delivery")
      .map((s) => s.route);
  }, [seoList]);

  const faqRouteCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const f of faqs) {
      const r = f.pageRoute || "/faqs";
      counts[r] = (counts[r] || 0) + 1;
    }
    return counts;
  }, [faqs]);

  const faqCategories = useMemo(() => {
    const base = faqRouteFilter === "all" ? faqs : faqs.filter((f) => f.pageRoute === faqRouteFilter);
    return ["all", ...Array.from(new Set(base.map((f) => f.category)))];
  }, [faqs, faqRouteFilter]);

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    return faqs.filter((f) => {
      if (faqRouteFilter !== "all" && f.pageRoute !== faqRouteFilter) return false;
      if (faqCat !== "all" && f.category !== faqCat) return false;
      if (!q) return true;
      return (
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.pageRoute.toLowerCase().includes(q)
      );
    });
  }, [faqs, faqRouteFilter, faqSearch, faqCat]);

  const mediaFolders = useMemo(() => {
    return ["all", ...Array.from(new Set(mediaFiles.map((m) => m.folder))).sort()];
  }, [mediaFiles]);

  const filteredMedia = useMemo(() => {
    const q = mediaSearch.trim().toLowerCase();
    return mediaFiles.filter((m) => {
      if (mediaFolderFilter !== "all" && m.folder !== mediaFolderFilter) return false;
      if (!q) return true;
      return m.url.toLowerCase().includes(q) || m.name.toLowerCase().includes(q);
    });
  }, [mediaFiles, mediaFolderFilter, mediaSearch]);

  // Paginated slices
  const safeSeoPage = Math.min(seoPage, Math.max(1, Math.ceil(filteredSeo.length / seoPageSize)));
  const pagedSeo = useMemo(
    () => filteredSeo.slice((safeSeoPage - 1) * seoPageSize, safeSeoPage * seoPageSize),
    [filteredSeo, safeSeoPage, seoPageSize]
  );

  const safeBlogPage = Math.min(blogPage, Math.max(1, Math.ceil(filteredBlogs.length / blogPageSize)));
  const pagedBlogs = useMemo(
    () => filteredBlogs.slice((safeBlogPage - 1) * blogPageSize, safeBlogPage * blogPageSize),
    [filteredBlogs, safeBlogPage, blogPageSize]
  );

  const safeFaqPage = Math.min(faqPage, Math.max(1, Math.ceil(filteredFaqs.length / faqPageSize)));
  const pagedFaqs = useMemo(
    () => filteredFaqs.slice((safeFaqPage - 1) * faqPageSize, safeFaqPage * faqPageSize),
    [filteredFaqs, safeFaqPage, faqPageSize]
  );

  const safeMediaPage = Math.min(mediaPage, Math.max(1, Math.ceil(filteredMedia.length / mediaPageSize)));
  const pagedMedia = useMemo(
    () => filteredMedia.slice((safeMediaPage - 1) * mediaPageSize, safeMediaPage * mediaPageSize),
    [filteredMedia, safeMediaPage, mediaPageSize]
  );

  const safeLeadPage = Math.min(leadPage, Math.max(1, Math.ceil(leads.length / leadPageSize)));
  const pagedLeads = useMemo(
    () => leads.slice((safeLeadPage - 1) * leadPageSize, safeLeadPage * leadPageSize),
    [leads, safeLeadPage, leadPageSize]
  );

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
    const bJson = (await bRes.json()) as { blogs?: AdminBlogRecord[]; viewConfig?: BlogViewConfig };
    const sJson = (await sRes.json()) as { entries?: SeoEntry[] };
    if (bJson.blogs) setBlogs(bJson.blogs);
    if (bJson.viewConfig) setBlogViewConfig(bJson.viewConfig);
    if (sJson.entries) setSeoList(sJson.entries);
    showToast(`Saved blog: ${data.blog.title}`);
  }

  async function saveBlogViewOptions(patch: Partial<BlogViewConfig>) {
    setSavingBlogViewCfg(true);
    try {
      const res = await fetch("/api/admin/blogs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { viewConfig?: BlogViewConfig; error?: string };
      if (!res.ok || !data.viewConfig) {
        showToast(data.error || "Failed to update blog view settings");
        return;
      }
      setBlogViewConfig(data.viewConfig);
      showToast("Updated blog view settings");
    } finally {
      setSavingBlogViewCfg(false);
    }
  }

  async function saveGlobalScripts(nextCfg: GlobalScriptsConfig) {
    setSavingGlobalScripts(true);
    try {
      const res = await fetch("/api/admin/global-scripts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextCfg),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        config?: GlobalScriptsConfig;
        error?: string;
      };
      if (!res.ok || !data.config) {
        showToast(data.error || "Failed to save global scripts");
        return;
      }
      setGlobalScripts(data.config);
      showToast("Saved global header & footer scripts");
    } finally {
      setSavingGlobalScripts(false);
    }
  }

  async function saveSiteTheme(nextTheme: SiteThemeConfig) {
    setSavingSiteTheme(true);
    try {
      const res = await fetch("/api/admin/theme", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextTheme),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        config?: SiteThemeConfig;
        error?: string;
      };
      if (!res.ok || !data.config) {
        showToast(data.error || "Failed to save website theme");
        return;
      }
      setSiteTheme(data.config);
      showToast(
        data.config.theme === "christmas"
          ? "Christmas Day Theme activated across website"
          : "Switched to Default Green Apple Theme"
      );
    } finally {
      setSavingSiteTheme(false);
    }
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

  async function handleMoveFaq(faq: FaqItem, dir: -1 | 1) {
    const group = faqs
      .filter((f) => f.pageRoute === faq.pageRoute)
      .sort((a, b) => a.order - b.order);
    const idx = group.findIndex((f) => f.id === faq.id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= group.length) return;
    const [moved] = group.splice(idx, 1);
    group.splice(target, 0, moved);
    const reindexedGroup = group.map((f, i) => ({ ...f, order: i + 1 }));
    const groupMap = new Map(reindexedGroup.map((f) => [f.id, f]));
    const updatedAll = faqs.map((f) => groupMap.get(f.id) || f);
    setFaqs(updatedAll);
    await fetch("/api/admin/faqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ faqs: updatedAll }),
    });
    showToast(`Updated FAQ order on ${faq.pageRoute}`);
  }

  async function uploadBulkFiles(filesList: File[]) {
    if (filesList.length === 0) return;
    setUploadingMedia(true);
    try {
      const fd = new FormData();
      fd.append("folder", mediaUploadFolder);
      filesList.forEach((f) => fd.append("files", f));
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as {
        file?: MediaFileItem;
        files?: MediaFileItem[];
        skipped?: Array<{ name: string; reason: string }>;
        error?: string;
      };
      const added = data.files || (data.file ? [data.file] : []);
      if (res.ok && added.length > 0) {
        setMediaFiles((prev) => [...added, ...prev]);
        const skipNote = data.skipped && data.skipped.length > 0 ? ` (${data.skipped.length} skipped)` : "";
        showToast(`Uploaded ${added.length} image(s) to /${mediaUploadFolder}${skipNote}`);
      } else {
        showToast(data.error || "Upload failed");
      }
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleUploadMedia(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    await uploadBulkFiles(selected);
  }

  async function deleteMediaUrls(urls: string[]) {
    if (urls.length === 0) return;
    const res = await fetch("/api/admin/media", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ urls }),
    });
    const data = (await res.json()) as { deleted?: string[]; failed?: Array<{ url: string; reason: string }>; error?: string };
    const removed = new Set(data.deleted || []);
    if (removed.size > 0) {
      setMediaFiles((prev) => prev.filter((m) => !removed.has(m.url)));
      setSelectedMediaUrls((prev) => prev.filter((u) => !removed.has(u)));
      showToast(`Removed ${removed.size} image(s)`);
    } else {
      showToast(data.error || data.failed?.[0]?.reason || "Failed to remove image(s)");
    }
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
                        views: 0,
                        showViews: true,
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
                        pageRoute: "/faqs",
                        question: "",
                        answer: "",
                        category: "General Moving",
                        order: faqs.filter((f) => f.pageRoute === "/faqs").length + 1,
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
                  {blogs.length - publishedBlogsCount} drafts &bull;{" "}
                  {blogs.reduce((sum, b) => sum + (b.views || 0), 0).toLocaleString()} total views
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

            <form
              className="adm-card"
              style={{ marginBottom: 20 }}
              onSubmit={(e) => {
                e.preventDefault();
                void saveSiteTheme(siteTheme);
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <Sparkles size={18} color={siteTheme.theme === "christmas" ? "#b91c1c" : "#00a859"} />
                  <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.12rem", margin: 0 }}>
                    Full-Website Seasonal Theme
                  </h2>
                  <span
                    className={`adm-badge ${
                      siteTheme.theme === "christmas" ? "adm-badge-red" : "adm-badge-green"
                    }`}
                  >
                    {siteTheme.theme === "christmas"
                      ? "Christmas Day Theme Active"
                      : "Default Green Apple Theme"}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <select
                    aria-label="Website theme mode"
                    className="adm-select"
                    style={{ width: "auto", minWidth: 210 }}
                    value={siteTheme.theme}
                    onChange={(e) =>
                      setSiteTheme({
                        ...siteTheme,
                        theme: e.target.value as "default" | "christmas",
                      })
                    }
                  >
                    <option value="christmas">Christmas Day Theme (Full Website)</option>
                    <option value="default">Default Green Apple Theme</option>
                  </select>
                  <button
                    type="submit"
                    disabled={savingSiteTheme}
                    className="adm-btn adm-btn-sm adm-btn-primary"
                  >
                    <Check size={14} /> {savingSiteTheme ? "Saving..." : "Save Theme"}
                  </button>
                </div>
              </div>

              {siteTheme.theme === "christmas" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.86rem", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={siteTheme.bannerEnabled}
                        onChange={(e) =>
                          setSiteTheme({ ...siteTheme, bannerEnabled: e.target.checked })
                        }
                      />
                      Show Christmas Announcement Ribbon
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.86rem", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={siteTheme.lightsGarland}
                        onChange={(e) =>
                          setSiteTheme({ ...siteTheme, lightsGarland: e.target.checked })
                        }
                      />
                      Show Twinkling Holiday Lights
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.86rem", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={siteTheme.snowfall}
                        onChange={(e) =>
                          setSiteTheme({ ...siteTheme, snowfall: e.target.checked })
                        }
                      />
                      Ambient Snowfall Effect
                    </label>
                  </div>
                  <div className="adm-field" style={{ marginBottom: 0 }}>
                    <label htmlFor="xmas-banner-text" className="adm-label">
                      Christmas Header Greeting Text
                    </label>
                    <input
                      id="xmas-banner-text"
                      className="adm-input"
                      value={siteTheme.bannerText}
                      onChange={(e) =>
                        setSiteTheme({ ...siteTheme, bannerText: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}
            </form>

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

            <div className="adm-card" style={{ marginBottom: 16, padding: "14px 18px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <Code2 size={18} color="#00a859" />
                  <strong style={{ fontSize: "0.94rem", color: "#0f172a" }}>
                    Global Header &amp; Footer Scripts
                  </strong>
                  <span
                    className={`adm-badge ${
                      globalScripts.headerEnabled && globalScripts.headerScript.trim()
                        ? "adm-badge-green"
                        : "adm-badge-slate"
                    }`}
                  >
                    Header (&lt;head&gt;):{" "}
                    {globalScripts.headerEnabled && globalScripts.headerScript.trim()
                      ? "Active"
                      : globalScripts.headerEnabled
                      ? "Enabled (Empty)"
                      : "Off"}
                  </span>
                  <span
                    className={`adm-badge ${
                      globalScripts.footerEnabled && globalScripts.footerScript.trim()
                        ? "adm-badge-green"
                        : "adm-badge-slate"
                    }`}
                  >
                    Footer (&lt;/body&gt;):{" "}
                    {globalScripts.footerEnabled && globalScripts.footerScript.trim()
                      ? "Active"
                      : globalScripts.footerEnabled
                      ? "Enabled (Empty)"
                      : "Off"}
                  </span>
                </div>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() => setShowGlobalScriptsPanel((v) => !v)}
                >
                  <Code2 size={14} />{" "}
                  {showGlobalScriptsPanel ? "Hide Global Scripts" : "Configure Global Scripts"}
                </button>
              </div>

              {showGlobalScriptsPanel && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void saveGlobalScripts(globalScripts);
                  }}
                  style={{
                    marginTop: 16,
                    paddingTop: 16,
                    borderTop: "1px solid #e2e8f0",
                  }}
                >
                  <div className="adm-grid-2">
                    <div className="adm-field" style={{ marginBottom: 12 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          marginBottom: 8,
                        }}
                      >
                        <label htmlFor="global-header-script" className="adm-label" style={{ marginBottom: 0 }}>
                          Header Script (&lt;head&gt;)
                        </label>
                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: "0.82rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={globalScripts.headerEnabled}
                            onChange={(e) =>
                              setGlobalScripts({ ...globalScripts, headerEnabled: e.target.checked })
                            }
                          />
                          Show in Header
                        </label>
                      </div>
                      <textarea
                        id="global-header-script"
                        rows={6}
                        className="adm-textarea"
                        style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.82rem" }}
                        value={globalScripts.headerScript}
                        onChange={(e) =>
                          setGlobalScripts({ ...globalScripts, headerScript: e.target.value })
                        }
                        placeholder={'<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>\n<meta name="google-site-verification" content="..." />'}
                      />
                    </div>

                    <div className="adm-field" style={{ marginBottom: 12 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          marginBottom: 8,
                        }}
                      >
                        <label htmlFor="global-footer-script" className="adm-label" style={{ marginBottom: 0 }}>
                          Footer Script (Before &lt;/body&gt;)
                        </label>
                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: "0.82rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={globalScripts.footerEnabled}
                            onChange={(e) =>
                              setGlobalScripts({ ...globalScripts, footerEnabled: e.target.checked })
                            }
                          />
                          Show in Footer
                        </label>
                      </div>
                      <textarea
                        id="global-footer-script"
                        rows={6}
                        className="adm-textarea"
                        style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.82rem" }}
                        value={globalScripts.footerScript}
                        onChange={(e) =>
                          setGlobalScripts({ ...globalScripts, footerScript: e.target.value })
                        }
                        placeholder={'<script>\n  // Custom footer tracking or chat script\n</script>'}
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                    <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                      Injected globally across all public pages when enabled (excluded from /admin).
                    </span>
                    <button
                      type="submit"
                      disabled={savingGlobalScripts}
                      className="adm-btn adm-btn-sm adm-btn-primary"
                    >
                      <Check size={14} />
                      {savingGlobalScripts ? "Saving..." : "Save Global Scripts"}
                    </button>
                  </div>
                </form>
              )}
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
                  onChange={(e) => {
                    setSeoSearch(e.target.value);
                    setSeoPage(1);
                  }}
                />
              </div>

              <div className="adm-filters">
                {["all", "core", "service", "location", "blog", "other"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`adm-pill ${seoCat === cat ? "active" : ""}`}
                    onClick={() => {
                      setSeoCat(cat);
                      setSeoPage(1);
                    }}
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
                  {pagedSeo.map((s) => (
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
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm"
                            onClick={() => setEditingSeo({ entry: s, isNew: false })}
                          >
                            <Pencil size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm adm-btn-danger"
                            aria-label={`Delete SEO for ${s.route}`}
                            onClick={() =>
                              askConfirm(
                                "Delete SEO entry?",
                                `Remove SEO metadata and JSON-LD for "${s.route}"?`,
                                async () => {
                                  const res = await fetch(
                                    `/api/admin/seo?route=${encodeURIComponent(s.route)}`,
                                    { method: "DELETE" }
                                  );
                                  const data = (await res.json()) as { deleted?: boolean; error?: string };
                                  if (!res.ok || !data.deleted) {
                                    showToast(data.error || "Failed to delete SEO entry");
                                    return;
                                  }
                                  setSeoList((prev) => prev.filter((x) => x.route !== s.route));
                                  showToast(`Deleted SEO for ${s.route}`);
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

            <Pagination
              currentPage={safeSeoPage}
              totalItems={filteredSeo.length}
              pageSize={seoPageSize}
              onPageChange={setSeoPage}
              onPageSizeChange={(sz) => {
                setSeoPageSize(sz);
                setSeoPage(1);
              }}
              pageSizeOptions={[15, 25, 50]}
              itemLabel="SEO routes"
            />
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
                      views: 0,
                      showViews: true,
                      updatedAt: "",
                    },
                  })
                }
              >
                <Plus size={16} /> New Blog Post
              </button>
            </div>

            <div
              className="adm-card"
              style={{
                marginBottom: 16,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
                padding: "14px 18px",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18 }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, color: "#0f172a", fontSize: "0.9rem" }}>
                  <Eye size={16} color="#00a859" />
                  Blog View Counter
                </div>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: savingBlogViewCfg ? "wait" : "pointer", fontSize: "0.86rem", color: "#334155", fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={blogViewConfig.countViews}
                    disabled={savingBlogViewCfg}
                    onChange={(e) => void saveBlogViewOptions({ countViews: e.target.checked })}
                  />
                  Count views automatically
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: savingBlogViewCfg ? "wait" : "pointer", fontSize: "0.86rem", color: "#334155", fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={blogViewConfig.showViewsOnPage}
                    disabled={savingBlogViewCfg}
                    onChange={(e) => void saveBlogViewOptions({ showViewsOnPage: e.target.checked })}
                  />
                  Show view count on blog pages
                </label>
              </div>
              <span className="adm-badge adm-badge-green">
                {blogs.reduce((sum, b) => sum + (b.views || 0), 0).toLocaleString()} Total Views
              </span>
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
                  onChange={(e) => {
                    setBlogSearch(e.target.value);
                    setBlogPage(1);
                  }}
                />
              </div>

              <div className="adm-filters">
                {["all", "published", "draft"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`adm-pill ${blogStatusFilter === st ? "active" : ""}`}
                    onClick={() => {
                      setBlogStatusFilter(st);
                      setBlogPage(1);
                    }}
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
                    <th>Views</th>
                    <th>FAQs</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedBlogs.map((b) => (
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
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 600, color: "#0f172a" }}>
                          <Eye size={13} color="#64748b" />
                          {(b.views ?? 0).toLocaleString()}
                        </span>
                        {b.showViews === false && (
                          <span style={{ marginLeft: 6, fontSize: "0.72rem", color: "#94a3b8" }}>(hidden)</span>
                        )}
                      </td>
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

            <Pagination
              currentPage={safeBlogPage}
              totalItems={filteredBlogs.length}
              pageSize={blogPageSize}
              onPageChange={setBlogPage}
              onPageSizeChange={(sz) => {
                setBlogPageSize(sz);
                setBlogPage(1);
              }}
              pageSizeOptions={[10, 20, 50]}
              itemLabel="blog posts"
            />
          </>
        )}

        {/* FAQS MANAGER */}
        {activeTab === "faqs" && (
          <>
            <div className="adm-topbar">
              <div>
                <h1 className="adm-page-title">Page-Wise FAQs Manager</h1>
                <p className="adm-page-sub">
                  Manage all {faqs.length} FAQs across {Object.keys(faqRouteCounts).length} pages, or add FAQs to any page with live FAQPage JSON-LD.
                </p>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => {
                  const targetRoute = faqRouteFilter === "all" ? "/faqs" : faqRouteFilter;
                  setEditingFaq({
                    isNew: true,
                    faq: {
                      id: "",
                      pageRoute: targetRoute,
                      question: "",
                      answer: "",
                      category: targetRoute === "/" ? "Homepage" : targetRoute === "/faqs" ? "General Moving" : "Service",
                      order: (faqRouteCounts[targetRoute] || 0) + 1,
                      published: true,
                      updatedAt: "",
                    },
                  });
                }}
              >
                <Plus size={16} />{" "}
                {faqRouteFilter === "all" ? "New FAQ" : `Add FAQ to ${faqRouteFilter}`}
              </button>
            </div>

            <div className="adm-toolbar">
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", flex: "1 1 520px", alignItems: "center" }}>
                <select
                  aria-label="Filter FAQs by page"
                  className="adm-select"
                  style={{ maxWidth: 320 }}
                  value={faqRouteFilter}
                  onChange={(e) => {
                    setFaqRouteFilter(e.target.value);
                    setFaqCat("all");
                    setFaqPage(1);
                  }}
                >
                  <option value="all">All Pages ({faqs.length} FAQs)</option>
                  <optgroup label="Pages with FAQs">
                    {nonBlogRoutes
                      .filter((r) => (faqRouteCounts[r] || 0) > 0)
                      .map((r) => (
                        <option key={r} value={r}>
                          {r === "/" ? "/ (Homepage)" : r} ({faqRouteCounts[r]})
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Pages without FAQs yet">
                    {nonBlogRoutes
                      .filter((r) => (faqRouteCounts[r] || 0) === 0)
                      .map((r) => (
                        <option key={r} value={r}>
                          {r} (0)
                        </option>
                      ))}
                  </optgroup>
                </select>

                <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 320 }}>
                  <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
                  <input
                    type="search"
                    className="adm-input"
                    style={{ paddingLeft: 36 }}
                    placeholder="Search FAQs..."
                    value={faqSearch}
                    onChange={(e) => {
                      setFaqSearch(e.target.value);
                      setFaqPage(1);
                    }}
                  />
                </div>
              </div>

              <div className="adm-filters">
                {faqCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`adm-pill ${faqCat === cat ? "active" : ""}`}
                    onClick={() => {
                      setFaqCat(cat);
                      setFaqPage(1);
                    }}
                  >
                    {cat === "all" ? "All Categories" : cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredFaqs.length === 0 ? (
              <div className="adm-card" style={{ textAlign: "center", padding: "40px 20px", color: "#64748b" }}>
                No FAQs on this page yet. Click{" "}
                <strong>{faqRouteFilter === "all" ? "New FAQ" : `Add FAQ to ${faqRouteFilter}`}</strong> to create one!
              </div>
            ) : (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {pagedFaqs.map((faq) => {
                  const group = faqs
                    .filter((f) => f.pageRoute === faq.pageRoute)
                    .sort((a, b) => a.order - b.order);
                  const posInGroup = group.findIndex((f) => f.id === faq.id);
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
                          <a
                            href={faq.pageRoute}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="adm-badge adm-badge-green"
                            style={{ textDecoration: "none" }}
                            title="Open live page"
                          >
                            {faq.pageRoute === "/" ? "/ (Home)" : faq.pageRoute} &nearr;
                          </a>
                          <span className="adm-badge adm-badge-slate">{faq.category}</span>
                          {!faq.published && <span className="adm-badge adm-badge-amber">Hidden</span>}
                        </div>
                        <h3 style={{ margin: "0 0 6px", fontSize: "1rem", color: "#0f172a" }}>{faq.question}</h3>
                        <p style={{ margin: 0, fontSize: "0.86rem", color: "#475569", lineHeight: 1.55 }}>
                          {faq.answer.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}
                        </p>
                      </div>

                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          disabled={posInGroup <= 0}
                          onClick={() => void handleMoveFaq(faq, -1)}
                          aria-label="Move FAQ up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          disabled={posInGroup >= group.length - 1}
                          onClick={() => void handleMoveFaq(faq, 1)}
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
                              `Remove "${faq.question}" from ${faq.pageRoute} and FAQPage schema?`,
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
                <Pagination
                  currentPage={safeFaqPage}
                  totalItems={filteredFaqs.length}
                  pageSize={faqPageSize}
                  onPageChange={setFaqPage}
                  onPageSizeChange={(sz) => {
                    setFaqPageSize(sz);
                    setFaqPage(1);
                  }}
                  pageSizeOptions={[15, 30, 50]}
                  itemLabel="FAQs"
                />
              </>
            )}
          </>
        )}

        {/* MEDIA LIBRARY */}
        {activeTab === "media" && (
          <>
            <div className="adm-topbar">
              <div>
                <h1 className="adm-page-title">Media &amp; Gallery Library</h1>
                <p className="adm-page-sub">
                  Bulk upload images into /gallery, /uploads, or /blog, or remove unused gallery and media images.
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <select
                  aria-label="Upload destination folder"
                  className="adm-select"
                  style={{ width: "auto", padding: "8px 12px", fontSize: "0.85rem" }}
                  value={mediaUploadFolder}
                  onChange={(e) => setMediaUploadFolder(e.target.value as "uploads" | "gallery" | "blog")}
                >
                  <option value="gallery">Upload to: /gallery</option>
                  <option value="uploads">Upload to: /uploads</option>
                  <option value="blog">Upload to: /blog</option>
                </select>
                <label className="adm-btn adm-btn-primary" style={{ cursor: "pointer" }}>
                  <Upload size={16} /> {uploadingMedia ? "Uploading..." : "Bulk Upload Images"}
                  <input type="file" accept="image/*" multiple onChange={handleUploadMedia} hidden />
                </label>
              </div>
            </div>

            {/* Drag-and-Drop Bulk Upload Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const dropped = Array.from(e.dataTransfer.files || []);
                void uploadBulkFiles(dropped);
              }}
              style={{
                border: `2px dashed ${dragActive ? "#00a859" : "#cbd5e1"}`,
                background: dragActive ? "#ecfdf5" : "#ffffff",
                borderRadius: 14,
                padding: "16px 20px",
                marginBottom: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                transition: "all 0.15s ease",
              }}
            >
              <div style={{ fontSize: "0.88rem", color: "#334155" }}>
                <strong>Drag &amp; drop multiple images here</strong> to bulk upload into{" "}
                <code>/assets/images/{mediaUploadFolder}/</code>
              </div>
              <span style={{ fontSize: "0.78rem", color: "#64748b" }}>PNG, JPG, WebP, AVIF, GIF, SVG</span>
            </div>

            <div className="adm-toolbar">
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", flex: "1 1 320px" }}>
                <input
                  type="search"
                  className="adm-input"
                  style={{ maxWidth: 320 }}
                  placeholder="Search media files..."
                  value={mediaSearch}
                  onChange={(e) => {
                    setMediaSearch(e.target.value);
                    setMediaPage(1);
                  }}
                />
                <span style={{ fontSize: "0.84rem", color: "#64748b" }}>{filteredMedia.length} images</span>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {pagedMedia.length > 0 && (
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm"
                    onClick={() => {
                      const pageUrls = pagedMedia.map((m) => m.url);
                      const allSelected = pageUrls.every((u) => selectedMediaUrls.includes(u));
                      if (allSelected) {
                        setSelectedMediaUrls((prev) => prev.filter((u) => !pageUrls.includes(u)));
                      } else {
                        setSelectedMediaUrls((prev) => Array.from(new Set([...prev, ...pageUrls])));
                      }
                    }}
                  >
                    {pagedMedia.every((m) => selectedMediaUrls.includes(m.url))
                      ? "Deselect Page"
                      : "Select Page"}
                  </button>
                )}

                {selectedMediaUrls.length > 0 && (
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm adm-btn-danger"
                    onClick={() =>
                      askConfirm(
                        `Remove ${selectedMediaUrls.length} selected image(s)?`,
                        `This will permanently delete ${selectedMediaUrls.length} image file(s) from public/assets/images/.`,
                        async () => deleteMediaUrls(selectedMediaUrls)
                      )
                    }
                  >
                    <Trash2 size={13} /> Delete Selected ({selectedMediaUrls.length})
                  </button>
                )}
              </div>
            </div>

            <div className="adm-filters" style={{ marginBottom: 14 }}>
              {mediaFolders.map((folder) => (
                <button
                  key={folder}
                  type="button"
                  className={`adm-pill ${mediaFolderFilter === folder ? "active" : ""}`}
                  onClick={() => {
                    setMediaFolderFilter(folder);
                    setMediaPage(1);
                  }}
                >
                  {folder === "all" ? `All (${mediaFiles.length})` : folder}
                </button>
              ))}
            </div>

            <div className="adm-media-grid">
              {pagedMedia.map((m) => {
                const isSelected = selectedMediaUrls.includes(m.url);
                return (
                  <div
                    key={m.url}
                    className="adm-media-card"
                    style={{
                      outline: isSelected ? "2px solid #00a859" : undefined,
                      position: "relative",
                    }}
                  >
                    <label
                      style={{
                        position: "absolute",
                        top: 8,
                        left: 8,
                        background: "rgba(255,255,255,0.92)",
                        borderRadius: 6,
                        padding: "3px 5px",
                        display: "inline-flex",
                        alignItems: "center",
                        cursor: "pointer",
                        boxShadow: "0 1px 4px rgba(0,0,0,0.12)",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        aria-label={`Select ${m.name}`}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedMediaUrls((prev) => [...prev, m.url]);
                          } else {
                            setSelectedMediaUrls((prev) => prev.filter((u) => u !== m.url));
                          }
                        }}
                      />
                    </label>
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
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm"
                          style={{ flex: 1 }}
                          onClick={() => {
                            void navigator.clipboard?.writeText(m.url);
                            showToast(`Copied ${m.url}`);
                          }}
                        >
                          <Copy size={12} /> Copy
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm adm-btn-danger"
                          aria-label={`Remove ${m.name}`}
                          onClick={() =>
                            askConfirm(
                              "Remove image?",
                              `Permanently delete "${m.url}" from the media/gallery library?`,
                              async () => deleteMediaUrls([m.url])
                            )
                          }
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination
              currentPage={safeMediaPage}
              totalItems={filteredMedia.length}
              pageSize={mediaPageSize}
              onPageChange={setMediaPage}
              onPageSizeChange={(sz) => {
                setMediaPageSize(sz);
                setMediaPage(1);
              }}
              pageSizeOptions={[24, 48, 96]}
              itemLabel="images"
            />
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
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                {smtpStatus && (
                  <span className={`adm-badge ${smtpStatus.configured ? "adm-badge-green" : "adm-badge-amber"}`}>
                    <Mail size={12} />
                    {smtpStatus.configured
                      ? `SMTP Ready (${smtpStatus.host}:${smtpStatus.port} → ${smtpStatus.to})`
                      : "SMTP Not Configured (.env)"}
                  </span>
                )}
                <button
                  type="button"
                  disabled={testingEmail}
                  className="adm-btn adm-btn-sm"
                  onClick={() => void handleSendTestEmail()}
                >
                  <Mail size={14} /> {testingEmail ? "Sending..." : "Send Test Email"}
                </button>
              </div>
            </div>

            {smtpStatus && (
              <form onSubmit={handleSaveRecipients} className="adm-card" style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                  <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.08rem", margin: 0 }}>
                    Email Notification Recipients (Multiple Emails Supported)
                  </h2>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.84rem", fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={recipAutoReply}
                      onChange={(e) => setRecipAutoReply(e.target.checked)}
                    />
                    Send confirmation auto-reply to customer
                  </label>
                </div>

                <div className="adm-grid-2">
                  <div className="adm-field" style={{ marginBottom: 10 }}>
                    <label htmlFor="recip-to" className="adm-label">To (comma-separated) *</label>
                    <input
                      id="recip-to"
                      className="adm-input"
                      value={recipTo}
                      onChange={(e) => setRecipTo(e.target.value)}
                      placeholder="owner@greenapplemovers.ca, dispatch@greenapplemovers.ca"
                      required
                    />
                  </div>
                  <div className="adm-grid-2" style={{ gap: 10 }}>
                    <div className="adm-field" style={{ marginBottom: 10 }}>
                      <label htmlFor="recip-cc" className="adm-label">CC (optional)</label>
                      <input
                        id="recip-cc"
                        className="adm-input"
                        value={recipCc}
                        onChange={(e) => setRecipCc(e.target.value)}
                        placeholder="team1@example.com, team2@example.com"
                      />
                    </div>
                    <div className="adm-field" style={{ marginBottom: 10 }}>
                      <label htmlFor="recip-bcc" className="adm-label">BCC (optional)</label>
                      <input
                        id="recip-bcc"
                        className="adm-input"
                        value={recipBcc}
                        onChange={(e) => setRecipBcc(e.target.value)}
                        placeholder="audit@example.com"
                      />
                    </div>
                  </div>
                </div>

                <button type="submit" disabled={savingRecips} className="adm-btn adm-btn-sm adm-btn-primary">
                  <Check size={14} /> {savingRecips ? "Saving..." : "Save Recipients"}
                </button>
              </form>
            )}

            {turnstileStatus && (
              <form onSubmit={handleSaveTurnstile} className="adm-card" style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <ShieldCheck size={18} color="#00a859" />
                    <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.08rem", margin: 0 }}>
                      Cloudflare Turnstile (Form Spam Protection)
                    </h2>
                    <span className={`adm-badge ${turnstileStatus.active ? "adm-badge-green" : "adm-badge-amber"}`}>
                      {turnstileStatus.active ? "Active on Quote Forms" : "Inactive (Add Keys to Activate)"}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.84rem", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={tsEnabled}
                        onChange={(e) => setTsEnabled(e.target.checked)}
                      />
                      Enable Turnstile
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.84rem", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={tsProtectAdmin}
                        onChange={(e) => setTsProtectAdmin(e.target.checked)}
                      />
                      Protect Admin Login
                    </label>
                  </div>
                </div>

                <div className="adm-grid-2">
                  <div className="adm-field" style={{ marginBottom: 10 }}>
                    <label htmlFor="ts-site-key" className="adm-label">Cloudflare Site Key</label>
                    <input
                      id="ts-site-key"
                      className="adm-input"
                      value={tsSiteKey}
                      onChange={(e) => setTsSiteKey(e.target.value)}
                      placeholder="0x4AAAAAAA..."
                    />
                  </div>
                  <div className="adm-grid-2" style={{ gap: 10 }}>
                    <div className="adm-field" style={{ marginBottom: 10 }}>
                      <label htmlFor="ts-secret-key" className="adm-label">
                        Secret Key {turnstileStatus.hasSecretKey ? "(Saved)" : ""}
                      </label>
                      <input
                        id="ts-secret-key"
                        type="password"
                        className="adm-input"
                        value={tsSecretKey}
                        onChange={(e) => setTsSecretKey(e.target.value)}
                        placeholder={
                          turnstileStatus.hasSecretKey
                            ? "Saved — enter new key to replace"
                            : "0x4AAAAAAA..."
                        }
                      />
                    </div>
                    <div className="adm-field" style={{ marginBottom: 10 }}>
                      <label htmlFor="ts-theme" className="adm-label">Widget Theme</label>
                      <select
                        id="ts-theme"
                        className="adm-select"
                        value={tsTheme}
                        onChange={(e) => setTsTheme(e.target.value as "light" | "dark" | "auto")}
                      >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                        <option value="auto">Auto</option>
                      </select>
                    </div>
                  </div>
                </div>

                <button type="submit" disabled={savingTurnstile} className="adm-btn adm-btn-sm adm-btn-primary">
                  <Check size={14} /> {savingTurnstile ? "Saving..." : "Save Turnstile Settings"}
                </button>
              </form>
            )}

            {leads.length === 0 ? (
              <div className="adm-card" style={{ textAlign: "center", padding: "48px 20px", color: "#64748b" }}>
                No quote submissions yet. Test submitting a form on /contact-us, /get-a-free-quote, or any blog post!
              </div>
            ) : (
              <>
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
                    {pagedLeads.map((l) => (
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

              <Pagination
                currentPage={safeLeadPage}
                totalItems={leads.length}
                pageSize={leadPageSize}
                onPageChange={setLeadPage}
                onPageSizeChange={(sz) => {
                  setLeadPageSize(sz);
                  setLeadPage(1);
                }}
                pageSizeOptions={[15, 25, 50]}
                itemLabel="leads"
              />
            </>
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
        onDelete={(route) =>
          askConfirm(
            "Delete SEO entry?",
            `Remove SEO metadata and JSON-LD for "${route}"?`,
            async () => {
              const res = await fetch(
                `/api/admin/seo?route=${encodeURIComponent(route)}`,
                { method: "DELETE" }
              );
              const data = (await res.json()) as { deleted?: boolean; error?: string };
              if (!res.ok || !data.deleted) {
                showToast(data.error || "Failed to delete SEO entry");
                return;
              }
              setSeoList((prev) => prev.filter((x) => x.route !== route));
              showToast(`Deleted SEO for ${route}`);
            }
          )
        }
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
        availableRoutes={nonBlogRoutes}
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
