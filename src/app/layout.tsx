import type { Metadata } from "next";
import Script from "next/script";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./cursors.css";

const mono = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--font-mono", weight: ["400", "500", "700"] });

const SITE_URL = "https://github.com/ismail-hafiane/portfolio";

export const metadata: Metadata = {
  metadataBase: new URL("https://portfolio-ismail-8d99.vercel.app"),
  title: "ismail — Ismail Hafiane · NOC workstation",
  description:
    "Ismail Hafiane: NOC Analyst (N1) in Morocco. 24/7 monitoring and incident management across AWS, OCI and Outscale. Enter the guest workstation.",
  keywords: ["Ismail Hafiane", "NOC Analyst", "SysAdmin", "Cloud Support", "Zabbix", "AWS", "OCI", "Outscale", "Morocco"],
  authors: [{ name: "Ismail Hafiane", url: "https://github.com/ismail-hafiane" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Ismail Workstation",
    title: "ismail — NOC / systems workstation",
    description: "Ismail Hafiane's portfolio as an interactive browser workstation: real terminal, local index, actual work inside.",
    images: [{ url: "/social-preview.png", width: 1280, height: 640, alt: "Ismail Workstation — Ismail Hafiane's portfolio" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ismail — NOC / systems workstation",
    description: "Ismail Hafiane's portfolio as an interactive browser workstation.",
    images: ["/social-preview.png"],
  },
  icons: { icon: "/favicon.svg" },
};

const THEME_INIT = `(function(){try{document.documentElement.dataset.theme="light";}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className={mono.variable}>
        <a href="#main" className="skip-link">skip to workspace</a>
        <noscript>
          <div style={{ padding: 24, fontFamily: "monospace", maxWidth: 640 }}>
            <h1>Ismail Hafiane (ismail)</h1>
            <p>NOC Analyst (N1) in Morocco. This portfolio is an interactive workstation and needs JavaScript.</p>
            <p>Work: 24/7 monitoring and incident management across AWS, OCI and Outscale. Status: open to work (NOC / SysAdmin / Cloud Support).</p>
            <p>GitHub: https://github.com/ismail-hafiane · Email: ismail.hafiane.it@gmail.com</p>
          </div>
        </noscript>
        {children}
      </body>
    </html>
  );
}
