import React from "react";
import Script from "next/script";
import { getSettings } from "@/lib/cms";
import { LegacySiteRuntime } from "@/components/LegacySiteRuntime";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();

  return (
    <>
      <link rel="stylesheet" href="/assets/css/style.min.css" />
      {settings.sharedTopBarCss && (
        <style dangerouslySetInnerHTML={{ __html: settings.sharedTopBarCss }} />
      )}

      {/* Top Utility Ribbon */}
      <div dangerouslySetInnerHTML={{ __html: settings.topBarHtml }} />

      {/* Main Sticky Header */}
      <div dangerouslySetInnerHTML={{ __html: settings.headerHtml }} />

      {/* Mobile Drawer */}
      <div dangerouslySetInnerHTML={{ __html: settings.mobileDrawerHtml }} />

      {/* Main Landmark */}
      <main id="main-content">{children}</main>

      {/* Site Footer */}
      <div dangerouslySetInnerHTML={{ __html: settings.footerHtml }} />

      {/* Floating WhatsApp */}
      <div dangerouslySetInnerHTML={{ __html: settings.whatsappFloatHtml }} />

      <LegacySiteRuntime />

      {settings.analytics?.gtag && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${settings.analytics.gtag}`}
            strategy="afterInteractive"
          />
          <Script id="gam-gtag-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${settings.analytics.gtag}');`}
          </Script>
        </>
      )}
    </>
  );
}
