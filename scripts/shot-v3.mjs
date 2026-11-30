// V3 screenshot sweep → ~/.hermes/cache/scratch/v3-*.png
import { chromium } from "playwright-core";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BASE_URL || "http://127.0.0.1:3001";

function detectChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
    process.env.PROGRAMFILES && `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
    process.env["PROGRAMFILES(X86)"] && `${process.env["PROGRAMFILES(X86)"]}\\Google\\Chrome\\Application\\chrome.exe`,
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

const DIR = process.env.TMPDIR || join(tmpdir(), "hermes-scratch");
const shots = [];
const shot = async (page, name) => {
  const p = `${DIR}/v3-${name}.png`;
  await page.screenshot({ path: p });
  shots.push(p);
  console.log("shot", name);
};

const browser = await chromium.launch({ executablePath: detectChrome(), args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.addInitScript(() => { try { localStorage.setItem("ismail-theme", "dark"); localStorage.setItem("ismail-seen", "1"); localStorage.setItem("ismail-onboard", "1"); localStorage.setItem("ismail-hint-seen", "1"); } catch {} });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));

const dev = (() => {
  try {
    return JSON.parse(process.env.DEV_PROC || "null");
  } catch {
    return null;
  }
})();

const enterWs = async () => {
  await page.getByRole("button", { name: /enter guest session/i }).click();
  await page.waitForTimeout(1600);
};
const term = async (cmd) => {
  await page.locator("main").click();
  await page.keyboard.press("Control+`");
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('[data-testid^="xterm-"]')];
    (els.find((e) => e.offsetParent !== null) ?? els[0])?.querySelector(".xterm-helper-textarea")?.focus();
  });
  await page.keyboard.type(cmd, { delay: 10 });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700);
};
const ask = async (q) => {
  await page.locator("main").click();
  await page.waitForTimeout(200);
  await page.keyboard.press("/");
  await page.waitForTimeout(400);
  await page.getByLabel("agent input").fill(q);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700);
};

// 1-2. boot + greeter
await page.goto(`${BASE}/?boot=1`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(450);
await shot(page, "1-boot");
await page.waitForTimeout(1500);
await shot(page, "2-greeter");

// 3-4. workstation home (guest lands straight in)
await page.getByRole("button", { name: /enter guest session/i }).click();
await page.waitForTimeout(1600);
await shot(page, "3-desktop");
await shot(page, "4-home");
// desktop page itself (waits behind minimize)
await page.getByRole("button", { name: "minimize", exact: true }).click();
await page.waitForTimeout(900);
await shot(page, "3b-launchers");
await page.keyboard.press("Alt+1");
await page.waitForTimeout(900);

// 5-6. browser goinfra + goinfra buffer
await term("cd ~/projects/goinfra");
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await shot(page, "5-browser");
await term("open README.md");
await page.waitForTimeout(500);
await shot(page, "6-buffer");
await term("open ~/projects/sysadmin-infra-project/README.md");
await page.waitForTimeout(500);
await shot(page, "6b-rail");

// 7. terminal neofetch
await term("neofetch");
await shot(page, "7-terminal");

// 8. two tabs
await page.getByLabel("new utility tab").click();
await page.getByRole("menuitem", { name: /new terminal/i }).waitFor({ timeout: 8000 });
await page.getByRole("menuitem", { name: /new terminal/i }).click();
await page.waitForTimeout(600);
await shot(page, "8-twotabs");

// 9. agent convo
await ask("hi");
await ask("what is GoInfra?");
await shot(page, "9-agent");

// 10-11. oss + calendar
await term(":bd");
await term("cd ~/oss");
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await shot(page, "10-oss");
await term("open ~/oss/repositories.md");
await page.waitForTimeout(500);
await shot(page, "11-oss-empty");

// 12. research
await term("open ~/research/learning/README.md");
await page.waitForTimeout(500);
await shot(page, "12-research");

// 13. about
await term(":bd");
await term("open ~/about/README.md");
await page.waitForTimeout(500);
await shot(page, "13-about");

// 14-15. orbit + constellation
await page.keyboard.press("Alt+2");
await page.waitForTimeout(2400);
await shot(page, "14-orbit");
await page.keyboard.press("Alt+3");
await page.waitForTimeout(6500); // let the force layout rest + autofit settle
await shot(page, "15-signal");
await page.keyboard.press("Alt+1");
await page.waitForTimeout(1100);

// 16. web tab (inline lookup)
await page.keyboard.press("Alt+1");
await page.waitForTimeout(900);
await page.locator("main").click();
await page.keyboard.press("Control+`");
await page.waitForTimeout(500);
await page.getByLabel("new utility tab").click();
await page.getByRole("menuitem", { name: "web", exact: true }).waitFor({ timeout: 8000 });
await page.getByRole("menuitem", { name: "web", exact: true }).click();
await page.waitForTimeout(600);
await shot(page, "16-webtab");

// 17. mobile
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/?open=~/projects/goinfra/README.md`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);
await shot(page, "17-mobile");

console.log("pageerrors:", errors.length ? errors : "none");
await browser.close();
