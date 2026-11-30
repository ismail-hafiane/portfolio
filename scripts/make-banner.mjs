// Generate Ismail-branded social previews (1280x640) from inline HTML/CSS.
// Usage: node scripts/make-banner.mjs
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function detectChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Google", "Chrome", "Application", "chrome.exe"),
    process.env.PROGRAMFILES && join(process.env.PROGRAMFILES, "Google", "Chrome", "Application", "chrome.exe"),
    process.env["PROGRAMFILES(X86)"] && join(process.env["PROGRAMFILES(X86)"], "Google", "Chrome", "Application", "chrome.exe"),
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/opt/google/chrome/chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error("Chrome not found. Set CHROME_PATH to a Chrome/Chromium executable.");
  return found;
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 1280px; height: 640px; }
  body {
    background: #0b0c11;
    color: #f4f2ec;
    font-family: "JetBrains Mono", "Cascadia Mono", Consolas, ui-monospace, monospace;
    overflow: hidden;
  }
  .frame {
    position: absolute;
    inset: 32px;
    border: 2px solid #454441;
    background: linear-gradient(135deg, #10121b 0%, #0b0c11 55%, #12101c 100%);
    padding: 72px 76px;
  }
  .bar {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 46px;
    background: #e9e4d6;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 20px;
  }
  .dot { width: 10px; height: 10px; border-radius: 50%; background: #8b90a7; }
  .dot.accent { background: #7c8aff; }
  .content {
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 26px;
  }
  .kicker {
    color: #7c8aff;
    font-size: 18px;
    letter-spacing: 0.42em;
    text-transform: uppercase;
  }
  h1 {
    margin: 0;
    font-size: 92px;
    line-height: 1;
    letter-spacing: -0.045em;
    font-weight: 700;
  }
  .role { margin: 0; color: #c9c6bd; font-size: 32px; }
  .stack { margin: 0; color: #8b90a7; font-size: 23px; }
  .rule { width: 104px; height: 4px; background: #7c8aff; }
</style>
</head>
<body>
  <div class="frame">
    <div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot accent"></span></div>
    <div class="content">
      <div class="kicker">interactive workstation</div>
      <h1>ISMAIL HAFIANE</h1>
      <p class="role">NOC Analyst · Morocco</p>
      <div class="rule"></div>
      <p class="stack">AWS · OCI · Outscale · Zabbix · Grafana</p>
    </div>
  </div>
</body>
</html>`;

const browser = await chromium.launch({ executablePath: detectChrome(), args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts?.ready);

const outputs = [
  "public/github-social-preview.png",
  "public/social-preview.png",
  "public/og-card.png",
].map((p) => join(root, p));

for (const out of outputs) {
  mkdirSync(dirname(out), { recursive: true });
  await page.screenshot({ path: out });
  console.log("banner ok:", out);
}

await browser.close();
