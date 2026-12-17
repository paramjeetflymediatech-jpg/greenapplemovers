import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getAllBlogs, getAllFaqs, getAllLeads, getAllSeo, getBlogViewConfig, getGlobalScriptsConfig, getSiteThemeConfig } from "@/lib/cms";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [seoMap, blogs, faqs, leads, blogViewConfig, globalScripts, siteTheme] = await Promise.all([
    getAllSeo(),
    getAllBlogs(true),
    getAllFaqs(false),
    getAllLeads(),
    getBlogViewConfig(),
    getGlobalScriptsConfig(),
    getSiteThemeConfig(),
  ]);

  const seoList = Object.values(seoMap).sort((a, b) => a.route.localeCompare(b.route));
  const enrichedBlogs = blogs.map((b) => ({
    ...b,
    seo: seoMap[`/${b.slug}`] ?? null,
  }));

  return (
    <AdminDashboardClient
      adminUser={session.user}
      initialSeo={seoList}
      initialBlogs={enrichedBlogs}
      initialFaqs={faqs}
      initialLeads={leads}
      initialBlogViewConfig={blogViewConfig}
      initialGlobalScripts={globalScripts}
      initialSiteTheme={siteTheme}
    />
  );
}
