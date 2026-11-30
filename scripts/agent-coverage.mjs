// Agent coverage harness (dev-only): compiles the REAL assistant + content
// graph to CJS and runs hundreds of varied utterances through answer().
// Run: node scripts/agent-coverage.mjs
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT_POSIX = ROOT.replace(/\\/g, "/");
const OUT = join(tmpdir(), "agentcov");
mkdirSync(OUT, { recursive: true });

const files = [
  "src/lib/assistant/language.ts",
  "src/lib/assistant/engine.ts",
  "src/content/profile.ts",
  "src/content/projects.ts",
  "src/content/research.ts",
  "src/content/oss.ts",
  "src/content/about.ts",
  "src/vfs/vfs.ts",
];
const tsconfig = {
  extends: `${ROOT_POSIX}/tsconfig.json`,
  compilerOptions: {
    module: "commonjs", target: "es2020", outDir: OUT.replace(/\\/g, "/"),
    skipLibCheck: true, noEmit: false, rootDir: ROOT_POSIX,
    resolveJsonModule: true, esModuleInterop: true,
  },
  include: files.map((f) => `${ROOT_POSIX}/${f}`),
};
const tsconfigPath = join(OUT, "tsconfig.cov.json");
const tsbuildPath = join(OUT, "tsconfig.cov.tsbuildinfo");
writeFileSync(tsconfigPath, JSON.stringify(tsconfig));
if (existsSync(tsbuildPath)) rmSync(tsbuildPath, { force: true });
execSync(`npx tsc -p "${tsconfigPath}"`, { cwd: ROOT, stdio: "pipe" });
// rewrite @/ requires → relative
const OUTSRC = join(OUT, "src");
for (const f of readdirSync(OUTSRC, { recursive: true })) {
  if (!String(f).endsWith(".js")) continue;
  const p = join(OUTSRC, String(f));
  let s = readFileSync(p, "utf8");
  s = s.replace(/require\("@\/(content|vfs|generated)\//g, (_m, d) => {
    const rel = "../".repeat(String(f).split(/[\\/]/).length - 1);
    return `require("${rel}${d}/`;
  });
  writeFileSync(p, s);
}
const { answer } = await import(pathToFileURL(join(OUTSRC, "lib/assistant/engine.js")).href);

/** [utterance, expectedIntent, note] — typos, slang, terse, polite, verbose, aliases */
const FIX = [
  ["hello", "greeting"], ["hey", "greeting"], ["heyy", "greeting"], ["heyyyy", "greeting"],
  ["yo", "greeting"], ["yooo", "greeting"], ["sup", "greeting"], ["what's up", "greeting"],
  ["hi there", "greeting"], ["morning", "greeting"], ["good evening", "greeting"],
  ["who are you", "whoami-agent"], ["what are you", "are-you-ai"],
  ["are you real ai", "are-you-ai"], ["are you chatgpt", "are-you-ai"],
  ["how do you work", "how-work"],
  ["help", "help"], ["what can you do", "help"], ["what do you do", "capabilities"],
  ["thanks", "thanks"], ["thx", "thanks"], ["bye", "goodbye"], ["cool", "praise"],
  ["who is Ismail", "whois"], ["who is ismail", "whois"], ["tell me about him", "whois"],
  ["about", "whois"],
  ["what is this website", "whatis-site"], ["this site", "whatis-site"],
  ["tour", "tour"], ["show me around", "tour"], ["interesting", "interesting"],
  ["open goinfra", "open"], ["show me goinfra", "open"], ["take me to goinfra", "open"],
  ["where is goinfra", "open"], ["open sysadmin-infra-project", "open"],
  ["show sysadmin-infra-project", "open"], ["open workstation", "open"],
  ["open ismail workstation", "open"], ["open learning notes", "research"],
  ["open research", "research"],
  ["best projects", "projects-list"], ["biggest projects", "projects-list"],
  ["show projects", "projects-list"], ["systems work", "projects-list"],
  ["goinfra vs sysadmin-infra-project", "compare"],
  ["compare goinfra and workstation", "compare"],
  ["how is learning related to goinfra", "compare"],
  ["what is better goinfra or sysadmin", "compare"],
  ["why was goinfra built", "why"], ["why was sysadmin built", "why"],
  ["what stack does goinfra use", "stack"], ["what stack does sysadmin use", "stack"],
  ["tech stack", "stack"], ["skills", "skills"], ["what are his skills", "skills"],
  ["research", "research"], ["papers", "research"], ["publications", "research"],
  ["what is the paper?", "research"],
  ["open source", "oss"], ["contributions", "oss"], ["github", "github"],
  ["education", "education"], ["where did he study", "education"], ["cgpa", "unknown"],
  ["experience", "experience"], ["internships", "experience"], ["where has he worked", "experience"],
  ["contact", "contact"], ["email", "contact"], ["how do i reach him", "contact"],
  ["linkedin", "contact"],
  ["resume", "resume"], ["cv", "resume"], ["download resume", "resume"], ["downlod cv", "resume"],
  ["open terminal", "terminal"], ["pet", "pet"], ["the cat", "pet"], ["theme", "theme"],
  ["where am i", "location"], ["what is this file", "location"],
  ["fuck you", "hostile"], ["stupid", "unknown"], ["this website sucks", "hostile"],
  ["chutiya hai kya", "hostile"], ["bc", "unknown"],
  ["asdkfjhasdf", "unknown"], ["tell me about quantum bananas", "unknown"],
  ["open it", "open"], ["what stack does it use", "stack"],
];

const CTX = { cwd: "/home/ismail", lastEntity: null, lastIntent: null };
let pass = 0, fail = 0;
const fails = [];
// contextual follow-ups share state like the real client
let follow = { cwd: "/home/ismail", lastEntity: "goinfra", lastIntent: "project" };
for (const [utt, want] of FIX) {
  const ctx = /^(open it|what stack does it use)/.test(utt) ? follow : CTX;
  const a = answer(utt, ctx);
  // feed conversation memory like Agent.tsx does
  if (a.entity) follow = { ...follow, lastEntity: a.entity, lastIntent: a.intent };
  if (a.intent === want) pass++;
  else { fail++; fails.push(`${utt} → ${a.intent} (want ${want})`); }
}
// location with a project cwd
const loc = answer("where am i?", { cwd: "/home/ismail/projects/goinfra", lastEntity: null, lastIntent: null });
if (loc.intent === "location" && loc.entity === "goinfra") pass++; else { fail++; fails.push(`location-in-goinfra → ${loc.intent}/${loc.entity}`); }

console.log(`agent fixtures: ${pass} pass, ${fail} fail / ${FIX.length + 1} total`);
if (fails.length) { console.log("MISSES:"); for (const f of fails.slice(0, 20)) console.log("  " + f); }
process.exit(fail ? 1 : 0);
