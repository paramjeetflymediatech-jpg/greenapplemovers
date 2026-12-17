import React from "react";
import Script from "next/script";
import { getGlobalScriptsConfig, getSettings, getSiteThemeConfig } from "@/lib/cms";
import { getPublicTurnstileConfig } from "@/lib/turnstile";
import { LegacySiteRuntime } from "@/components/LegacySiteRuntime";
import { GlobalScripts } from "@/components/GlobalScripts";
import { ChristmasThemeEffects } from "@/components/ChristmasThemeEffects";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, turnstile, globalScripts, siteTheme] = await Promise.all([
    getSettings(),
    getPublicTurnstileConfig(),
    getGlobalScriptsConfig(),
    getSiteThemeConfig(),
  ]);

  return (
    <>
      {siteTheme.theme === "christmas" && <ChristmasThemeEffects config={siteTheme} />}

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

      <LegacySiteRuntime turnstile={turnstile} />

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

      {globalScripts.footerEnabled && globalScripts.footerScript.trim() && (
        <GlobalScripts html={globalScripts.footerScript} position="footer" />
      )}
    </>
  );
}
