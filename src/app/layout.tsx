import type { Metadata } from "next";
import { DM_Sans, Lora } from "next/font/google";
import { getBaseUrl } from "@/lib/cms";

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${lora.variable}`}>
      <body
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
