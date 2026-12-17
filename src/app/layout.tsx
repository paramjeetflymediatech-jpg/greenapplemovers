import type { Metadata } from "next";
import { headers } from "next/headers";
import { DM_Sans, Lora } from "next/font/google";
import { getBaseUrl, getGlobalScriptsConfig, getRouteHeadData, getSettings, getSiteThemeConfig } from "@/lib/cms";
import { GlobalScripts } from "@/components/GlobalScripts";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-lora",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const baseUrl = await getBaseUrl();
  return {
    metadataBase: new URL(baseUrl),
    icons: {
      icon: [
        { url: "/favicon.ico" },
        { url: "/assets/images/logo.png", type: "image/png" },
      ],
      apple: "/assets/images/logo.png",
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const pathname = h.get("x-gam-pathname") || "/";
  const isAdmin = pathname.startsWith("/admin");

  const [settings, headData, globalScripts, siteTheme] = isAdmin
    ? [null, { jsonLd: [], stylesheets: [], inlineStyles: [] }, null, null]
    : await Promise.all([
        getSettings(),
        getRouteHeadData(pathname),
        getGlobalScriptsConfig(),
        getSiteThemeConfig(),
      ]);
  const isXmas = !isAdmin && siteTheme?.theme === "christmas";

  return (
    <html lang="en" className={`${dmSans.variable} ${lora.variable}`}>
      <head>
        {!isAdmin && (
          <>
            <link rel="stylesheet" href="/assets/css/style.min.css" />
            {settings?.sharedTopBarCss && (
              <style dangerouslySetInnerHTML={{ __html: settings.sharedTopBarCss }} />
            )}
            {headData.stylesheets.map((href) => (
              <link key={href} rel="stylesheet" href={href} data-gam-page-css="1" />
            ))}
            {headData.inlineStyles.map((css, i) => (
              <style
                key={i}
                data-gam-page-style="1"
                dangerouslySetInnerHTML={{ __html: css }}
              />
            ))}
            {headData.jsonLd.map((block, idx) => (
              <script
                key={idx}
                type="application/ld+json"
                data-gam-jsonld="1"
                data-gam-route={pathname}
                dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }}
              />
            ))}
            {globalScripts?.headerEnabled && globalScripts.headerScript.trim() && (
              <GlobalScripts html={globalScripts.headerScript} position="header" />
            )}
            {isXmas && (
              <link rel="stylesheet" href="/assets/css/christmas-theme.css" data-gam-theme="christmas" />
            )}
          </>
        )}
      </head>
      <body
        className={isXmas ? "gam-xmas-theme" : undefined}
        style={
          {
            "--font-body": "var(--font-dm-sans), -apple-system, BlinkMacSystemFont, sans-serif",
            "--font-nav": "var(--font-dm-sans), -apple-system, BlinkMacSystemFont, sans-serif",
            "--font-heading": "var(--font-lora), Georgia, serif",
            "--font-mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
          } as React.CSSProperties
        }
      >
        {children}
      </body>
    </html>
  );
}
