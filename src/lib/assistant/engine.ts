// Deterministic conversational agent — no LLM, no key, no server.
// normalize → entities (aliases/fuzzy) → intent → context → compose
// from the same content + VFS the rest of the workstation reads.
import { profile } from "@/content/profile";
import { projects, getProject, dirOf } from "@/content/projects";
import { paper, researchEval } from "@/content/research";
import { prs, ossNote } from "@/content/oss";
import { HOME } from "@/vfs/vfs";
import gh from "@/generated/github.json";
import { normalize, pick, V, PROFANE } from "./language";

export interface AgentCtx {
  cwd: string;
  lastEntity: string | null;
  lastIntent: string | null;
}

export interface AgentAction {
  label: string;
  run: string;
}

export interface AgentAnswer {
  intent: string;
  entity: string | null;
  smalltalk: boolean;
  body: string[];
  sources: string[];
  actions: AgentAction[];
  trace: string[];
}

const STOP = new Set("what,whats,does,doing,did,do,are,is,the,a,an,of,to,for,you,your,me,my,i,how,why,tell,show,give,about,and,or,any,have,has,had,been,there,with,that,this,it,in,on,as,at,by,his,he,its,it's,im,hey,hello,hi,please,kindly".split(","));

export function tokenize(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s+\-#/]/g, " ").split(/\s+/).filter((t) => t && !STOP.has(t) && !PROFANE.has(t));
}

// entity → aliases. resolution: exact alias ⊂ raw, else fuzzy token overlap.
// Every entity resolves to a real VFS shelf — no invented projects or papers.
const ENTITIES: { id: string; aliases: string[] }[] = [
  { id: "goinfra", aliases: ["goinfra", "go infra", "go web server", "nginx", "prometheus", "grafana"] },
  { id: "sysadmin", aliases: ["sysadmin", "sysadmin-infra-project", "automated infrastructure", "ansible", "zabbix", "azure", "monitoring stack"] },
  { id: "workstation", aliases: ["workstation", "portfolio site", "this site", "this portfolio", "ismail workstation"] },
  { id: "learning", aliases: ["learning", "learning log", "notes", "rhcsa", "devops", "research", "publication", "paper", "manuscript", "arxiv"] },
  { id: "homelab", aliases: ["homelab", "home lab", "labs", "lab practice"] },
  { id: "notable", aliases: ["notable", "record", "history", "roles", "achievements", "awards", "certificates", "certifications", "credentials"] },
  { id: "skills", aliases: ["skills", "skill", "tech stack", "technologies", "tools", "toolchain"] },
  { id: "education", aliases: ["education", "college", "degree", "school", "ofppt", "estem", "bac+2", "licence", "studying", "study"] },
  { id: "experience", aliases: ["experience", "internship", "worked", "zen networks", "zen", "elavi", "noc", "incident", "cloud support"] },
  { id: "github", aliases: ["github", "github profile", "stars", "repositories", "repos"] },
  { id: "oss", aliases: ["oss", "open source", "opensource", "contributions", "prs", "pull requests", "upstream", "merged"] },
  { id: "resume", aliases: ["resume", "cv"] },
  { id: "contact", aliases: ["contact", "email", "hire", "reach", "linkedin"] },
  { id: "about", aliases: ["ismail", "ismail hafiane", "yourself", "who"] },
];

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** fuzzy tolerance scales with token length — short tokens get d≤1 */
function fuzzyLimit(t: string): number {
  return t.length >= 6 ? 2 : 1;
}

function detectEntity(raw: string, tokens: string[], ctx: AgentCtx): { id: string | null; trace: string } {
  const r = raw.toLowerCase();
  for (const e of ENTITIES) {
    for (const a of e.aliases) {
      if (a.includes(" ") ? r.includes(a) : tokens.includes(a)) return { id: e.id, trace: `entity ${e.id} via alias “${a}”` };
    }
  }
  let best: { id: string; alias: string; d: number } | null = null;
  for (const t of tokens) {
    if (t.length < 4) continue;
    const lim = fuzzyLimit(t);
    for (const e of ENTITIES)
      for (const a of e.aliases) {
        if (a.includes(" ")) continue;
        const d = levenshtein(t, a);
        if (d <= lim && (!best || d < best.d)) best = { id: e.id, alias: a, d };
      }
  }
  if (best) return { id: best.id, trace: `entity ${best.id} via fuzzy “${best.alias}” (d=${best.d})` };
  if (/^(it|that|this)\b/.test(r) || /\b(it|that|this one|that one|the notes|his stack|this project|this repo|here)\b/.test(r)) {
    if (ctx.lastEntity) return { id: ctx.lastEntity, trace: `entity ${ctx.lastEntity} via conversation context` };
  }
  if (ctx.lastEntity && tokens.length <= 5 && /stack|result|why|built|tech|notes|role/.test(r))
    return { id: ctx.lastEntity, trace: `entity ${ctx.lastEntity} via short follow-up` };
  return { id: null, trace: "no entity matched" };
}

/** all entities mentioned, in order — exact AND fuzzy */
function detectAllEntities(raw: string, tokens: string[]): string[] {
  const r = raw.toLowerCase();
  const found: { id: string; at: number }[] = [];
  for (const e of ENTITIES) {
    let at = -1;
    for (const a of e.aliases) {
      const exact = a.includes(" ") ? r.indexOf(a) : tokens.includes(a) ? r.indexOf(a) : -1;
      if (exact >= 0) { at = exact; break; }
    }
    if (at < 0) {
      for (const t of tokens) {
        if (t.length < 4) continue;
        const lim = fuzzyLimit(t);
        for (const a of e.aliases) {
          if (a.includes(" ")) continue;
          if (levenshtein(t, a) <= lim) { at = r.indexOf(t); break; }
        }
        if (at >= 0) break;
      }
    }
    if (at >= 0) found.push({ id: e.id, at });
  }
  return [...new Map(found.sort((x, y) => x.at - y.at).map((f) => [f.id, f.id])).keys()];
}

type Intent =
  | "greeting" | "help" | "capabilities" | "whoami-agent" | "whois" | "thanks" | "praise"
  | "tour" | "interesting" | "whatis-site" | "are-you-ai" | "how-work" | "goodbye"
  | "project" | "why" | "stack" | "results" | "research" | "oss" | "oss-detail"
  | "projects-list" | "ml-list" | "contact" | "resume" | "open" | "theme" | "pet" | "terminal" | "unknown"
  | "compare" | "education" | "experience" | "competitions" | "skills" | "download" | "location" | "github" | "hostile";

function detectIntent(r: string, tokens: string[], hasEntity: boolean, allEntities: string[], ctx: AgentCtx): Intent {
  const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const has = (...ws: string[]) => ws.some((w) => (w.includes(" ") ? r.includes(w) : new RegExp(`\\b${esc(w)}\\b`).test(r)));
  if (/^(hi|hey|hello|yo|sup|howdy|namaste|morning|evening|afternoon)\b/.test(r) || /\bgood (morning|evening|afternoon)\b/.test(r) || /^what is up$/.test(r) || ["hi", "hey", "hello", "yo", "sup", "morning", "evening", "afternoon"].includes(r)) return "greeting";
  if (/^(thanks|thank you|thx|ty|dhanyavad|shukriya)\b/.test(r)) return "thanks";
  if (/^(bye|goodbye|see you|later|alvida|chalta hu|good ?night)\b/.test(r)) return "goodbye";
  if (/\b(cool|nice|awesome|great|neat|sweet|mast|badhiya)\b/.test(r) && tokens.length <= 3) return "praise";
  if (/\b(vs|versus|compare|comparison|difference between|differ|better|relation between|how related|how.*related|connected)\b/.test(r)) return "compare";
  if (has("who are you", "who-are") || (has("who") && !hasEntity)) return "whoami-agent";
  if (has("who is", "who-is") || has("ismail", "yourself", "about you", "introduce", "about him") || r === "about") return "whois";
  if (has("are you", "real ai", "llm", "chatgpt", "model", "gpt", "bot", "robot")) return "are-you-ai";
  if (has("how do you work", "how-work", "how work") || (has("how") && has("work"))) return "how-work";
  if (has("help") || r.includes("what can you")) return "help";
  if (has("capabilities", "what do") && has("do")) return "capabilities";
  if (has("where am i", "current location", "current file", "this file", "this folder", "this directory", "what am i", "looking at") || (r.includes("what is this") && ctx.cwd !== HOME)) return "location";
  if (has("show me around", "tour", "where should i start", "where start", "start")) return "tour";
  if (has("interesting", "cool stuff", "worth")) return "interesting";
  if (has("what is this", "this website", "this site", "what is ismail", "look like linux", "why linux", "looks like")) return "whatis-site";
  if (/open source|opensource/.test(r)) return "oss";
  const backgroundWhere = /\bwhere (did|has|does)\b/.test(r) && !/terminal|notes|learning|resume|\bcv\b|contact|github/.test(r);
  if ((has("open", "show", "take me", "go to", "navigate") || (/\b(open|launch|start|bring up|where)\b/.test(r) && !backgroundWhere)) && !/projects|portfolio/.test(r)) {
    if (has("terminal", "shell", "console")) return "terminal";
    if (has("notes", "learning", "research")) return "research";
    return "open";
  }
  if (has("download", "downloading", "get the", "save the")) return "download";
  if (has("dark mode", "light mode", "theme")) return "theme";
  if (has("pet", "creature", "companion", "hide pet", "cat")) return "pet";
  if (has("education", "college", "degree", "school", "ofppt", "estem", "studying", "study", "studied", "coursework", "graduate", "masters") && !/case study/.test(r)) return "education";
  if (has("experience", "internship", "internships", "worked", "zen networks", "elavi", "noc", "leadership", "organizations", "worked at") || /\bwhere has he\b/.test(r)) return "experience";
  if (has("competition", "competitions", "hackathon", "hackathons", "won", "win", "finalist", "prize", "award", "awards", "certificate", "certificates")) return "competitions";
  if (has("skills", "skill")) return "skills";
  if (has("github") && !has("oss", "opensource", "contribution", "merged", "upstream")) return "github";
  if (has("why", "motivation", "reason", "purpose") && (has("built", "build", "make", "exist") || hasEntity)) return "why";
  if (has("stack", "tech", "technologies", "language", "framework", "built with", "built-with", "using", "use")) return "stack";
  if (has("result", "results", "metric", "metrics", "evaluation", "eval", "score", "scores", "numbers", "accuracy")) return "results";
  if (has("paper", "arxiv", "learning", "research", "publication", "study", "notes")) return "research";
  if (has("oss", "opensource", "contribution", "contributions", "prs", "upstream", "merged", "open source")) return "oss";
  if (has("contact", "email", "hire", "reach", "linkedin")) return "contact";
  if (has("resume", "cv")) return "resume";
  if (has("python") && has("use", "using", "projects")) return "ml-list";
  if (allEntities.includes("notable")) return "competitions";
  if (has("project", "projects", "work", "built", "portfolio", "best", "systems", "cloud")) return "projects-list";
  if (allEntities.includes("learning") || allEntities.includes("homelab")) return "research";
  if (allEntities.includes("oss")) return "oss";
  if (allEntities.includes("contact")) return "contact";
  if (allEntities.includes("github")) return "github";
  if (allEntities.includes("resume")) return "resume";
  if (allEntities.includes("education")) return "education";
  if (allEntities.includes("experience")) return "experience";
  if (allEntities.includes("skills")) return "skills";
  return hasEntity ? "project" : "unknown";
}

const pathFor = (entity: string): string | null => {
  const p = getProject(entity);
  if (p) return `${dirOf(p)}/README.md`;
  if (entity === "learning") return `${HOME}/research/learning/README.md`;
  if (entity === "homelab") return `${HOME}/research/homelab/README.md`;
  if (entity === "oss") return `${HOME}/oss/repositories.md`;
  if (entity === "about") return `${HOME}/about/README.md`;
  if (entity === "notable" || entity === "education" || entity === "experience") return `${HOME}/about/notable.md`;
  if (entity === "skills") return `${HOME}/about/README.md`;
  if (entity === "contact" || entity === "github") return `${HOME}/contact.json`;
  if (entity === "resume") return `${HOME}/about/resume.pdf`;
  return null;
};

export function answer(rawInput: string, ctx: AgentCtx): AgentAnswer {
  const norm = normalize(rawInput.trim());
  const r = norm.text;
  const tokens = tokenize(r);
  const allEntities = detectAllEntities(r, tokens);
  const { id: entity, trace: entityTrace } = detectEntity(r, tokens, ctx);
  let intent = detectIntent(r, tokens, !!entity, allEntities, ctx);
  // Navigation verbs win over identity/entity chatter ("open ismail workstation", "open it").
  const navigational = /^(open|show me|take me(?: to)?|go to|navigate|launch|where is)\b/.test(r);
  const explicitSpecial = /\b(resume|cv|terminal|shell|console|notes|learning|research|open source|opensource)\b/.test(r);
  if (navigational && entity && entity !== "about" && !explicitSpecial) {
    if (/\b(terminal|shell|console)\b/.test(r)) intent = "terminal";
    else if (/\b(notes|learning|research)\b/.test(r)) intent = "research";
    else intent = "open";
  }
  if (navigational && /\b(it|that|this)\b/.test(r) && ctx.lastEntity && !explicitSpecial) intent = "open";
  const SMALLTALK_ONLY = new Set(["unknown", "greeting", "praise", "whatis-site", "whoami-agent", "tour", "help"]);
  if (norm.hostileWords && (intent === "unknown" || (!entity && SMALLTALK_ONLY.has(intent)))) intent = "hostile";
  const trace = [entityTrace, `intent ${intent}`, norm.casual ? "profanity stripped, request routed" : "clean"];
  const src = entity ? pathFor(entity) : null;

  const small = (body: string[], actions: AgentAction[] = []): AgentAnswer =>
    ({ intent, entity, smalltalk: true, body, sources: [], actions, trace });

  const projectsListAnswer = (): AgentAnswer => ({
    intent, entity, smalltalk: false,
    body: [
      "three things are indexed here:",
      ...projects.map((p) => `· ${p.slug} — ${p.blurb}`),
      "plus ~/research/learning and ~/research/homelab for notes. no invented products or papers.",
    ],
    sources: [`${HOME}/projects`],
    actions: [{ label: "browse projects", run: "open projects" }],
    trace,
  });

  switch (intent) {
    case "hostile": {
      const [line] = pick(norm.hinglish && Math.random() < 0.5 ? V.hostileHi : V.hostile);
      return small([line, "projects, notes, background — or ask me to open something."], [
        { label: "goinfra", run: "open goinfra" }, { label: "tour", run: "tour" },
      ]);
    }
    case "greeting":
      return small(pick(V.greeting));
    case "thanks":
      return small([pick(V.thanks)]);
    case "praise":
      return small(["thanks — Ismail built the place, I just index it. want the tour?"], [{ label: "tour", run: "tour" }]);
    case "goodbye":
      return small([pick(V.farewell)]);
    case "whoami-agent": {
      const [line] = pick(V.whoami);
      return small([line, "ask “how do you work?” if you want the honest internals."], [{ label: "how it works", run: "how do you work?" }]);
    }
    case "are-you-ai":
      return small([
        "Not in the way you mean. I'm a classical expert system: token matching, synonyms, fuzzy lookup, conversation context — over a structured index of this portfolio.",
        "I understand the shape of Ismail's verified work. I don't generate anything.",
      ]);
    case "how-work":
      return small([
        "normalize → entity aliases (fuzzy, edit-distance ≤ 2) → intent scoring → conversation context (last entity wins short follow-ups) → compose from the same content files the file browser reads.",
        "developers: run `assistant --debug \"<question>\"` in the terminal for the match trace.",
      ]);
    case "help":
    case "capabilities":
      return small([
        "I can:",
        "· explain the projects, learning notes and work history",
        "· answer follow-ups — “what stack does it use?” remembers what “it” is",
        "· open things, show evidence, switch theme, summon the terminal",
        "try: “open goinfra” · “what is he learning?” · “what skills are on record?”",
      ], [
        { label: "goinfra", run: "open goinfra" },
        { label: "learning", run: "show me the notes" },
        { label: "OSS", run: "open oss" },
      ]);
    case "tour":
      return small([
        "start at ~/projects/goinfra — the production-shaped web stack. then ~/projects/sysadmin-infra-project for Ansible/Zabbix, ~/research/learning for the notes, and ~/about for the human.",
        "everything opens with double-click or Enter; `:` jumps to the terminal.",
      ], [
        { label: "GoInfra", run: "open goinfra" },
        { label: "learning", run: "open learning" },
        { label: "about", run: "open about" },
      ]);
    case "interesting":
      return small([
        "most visitors go: GoInfra → the Ansible/Zabbix deployment → the homelab notes → the pet. in that order, roughly.",
      ], [{ label: "start: GoInfra", run: "open goinfra" }]);
    case "whatis-site":
      return small([
        "this is Ismail Hafiane's portfolio, disguised as his Linux workstation: a real file tree, terminal sessions, learning notes, and a creature that lives in the statusline.",
        "you're a guest. it's read-only. nothing here can break.",
      ]);
    case "whois": {
      const degree = `${profile.education.school} — ${profile.education.degree} (${profile.education.expected}).`;
      return small([
        `${profile.name} (${profile.handle}) — ${profile.tagline}`,
        ...profile.aboutLong.slice(0, 2),
        degree,
        "more of the human: ~/about/README.md — dated roles and education: ~/about/notable.md.",
      ], [{ label: "about file", run: "open about" }, { label: "contact", run: "how can I contact Ismail?" }]);
    }
    case "contact":
      return {
        intent, entity, smalltalk: false,
        body: [
          "direct lines — the panel has copy buttons:",
          `github: ${profile.links.github}`,
          `linkedin: ${profile.links.linkedin}`,
          `email: ${profile.links.email.replace(/^mailto:/, "")}`,
        ],
        sources: [`${HOME}/contact.json`],
        actions: [{ label: "open contact", run: "contact" }],
        trace,
      };
    case "resume":
      return {
        intent, entity, smalltalk: false,
        body: ["the CV is at ~/about/resume.pdf — plus the dated record around it:", "background + education: ~/about/README.md · roles and education: ~/about/notable.md."],
        sources: [`${HOME}/about/resume.pdf`, `${HOME}/about/notable.md`],
        actions: [{ label: "open resume", run: "open resume" }, { label: "open notable", run: "open notable" }, { label: "about", run: "open about" }],
        trace,
      };
    case "theme":
      return small([
        r.includes("light") ? "light it is." : r.includes("dark") ? "back to the dark." : "theme toggled.",
      ], [{ label: "toggle theme", run: "theme" }]);
    case "pet":
      return small([
        r.includes("hide") || r.includes("off") ? "creature dismissed. the statusline feels emptier already." : "the creature lives in the statusline and roams the desktop. click it — it waves.",
      ], [{ label: "toggle pet", run: "pet" }]);
    case "terminal":
      return small(["terminal opening in the right dock — each tab keeps its own cwd and history."], [{ label: "open terminal", run: "terminal" }]);
    case "compare": {
      const cands = allEntities.filter((e) => getProject(e) || ["learning", "homelab", "oss"].includes(e));
      const pair = [...cands];
      if (pair.length === 1 && ctx.lastEntity && ctx.lastEntity !== pair[0] && (getProject(ctx.lastEntity) || ["learning", "homelab", "oss"].includes(ctx.lastEntity))) pair.unshift(ctx.lastEntity);
      if (pair.length < 2) {
        const sug = entity ? ` I have “${entity}” — name a second thing to compare it with.` : " name two things and I'll lay them side by side.";
        return small([`compare what with what?${sug}`, "try “goinfra vs sysadmin-infra-project” or “how is homelab related to learning?”"]);
      }
      const describe = (id: string): string => {
        const p = getProject(id);
        if (p) return `· ${p.name} (${p.domain}) — ${p.blurb}`;
        if (id === "learning") return `· learning notes — ${paper.title}`;
        if (id === "homelab") return `· homelab notes — ${pixelLabel()}`;
        return `· public repositories — ${ossNote}`;
      };
      const [a, b] = pair;
      const pa = getProject(a), pb = getProject(b);
      const shared = pa && pb ? pa.stack.filter((s) => pb.stack.includes(s)) : [];
      return {
        intent, entity: a, smalltalk: false,
        body: [
          `${a} × ${b} — both indexed, here's the honest shape:`,
          describe(a), describe(b),
          shared.length ? `shared ground: ${shared.join(" · ")}.` : "different stacks, different problems — the overlap is Ismail, not the tech.",
          "evidence lives in each project's README, not here.",
        ],
        sources: [pathFor(a), pathFor(b)].filter((s): s is string => !!s),
        actions: [{ label: `open ${a}`, run: `open ${a}` }, { label: `open ${b}`, run: `open ${b}` }],
        trace,
      };
    }
    case "education":
      return {
        intent, entity: "education", smalltalk: false,
        body: [
          "education on record:",
          "· Bac+2 Digital Infrastructure, Systems & Networks — OFPPT Settat (2023–2025).",
          "· Licence in Computer Systems & Networks Engineering — ESTEM (2025–Now).",
          "· RHCSA and DevOps fundamentals are current self-study, not a completed credential.",
        ],
        sources: [`${HOME}/about/README.md`, `${HOME}/about/notable.md`],
        actions: [{ label: "about file", run: "open about" }, { label: "notable", run: "open notable" }],
        trace,
      };
    case "experience":
      return {
        intent, entity: "experience", smalltalk: false,
        body: [
          "work history on record:",
          "· Zen Networks Inc. — NOC Analyst N1 (2025-Nov): monitoring and incident management across AWS, OCI and Outscale.",
          "· ELAVI — IT Technician internship (2025-Jul): N1 user support and LAN/Wi-Fi incidents.",
          "full dated record lives in notable.md.",
        ],
        sources: [`${HOME}/about/notable.md`],
        actions: [{ label: "open record", run: "open notable" }],
        trace,
      };
    case "competitions":
      return {
        intent, entity: "notable", smalltalk: false,
        body: [
          "no competition, publication or certificate claim is invented in this workstation.",
          "the notable file contains only dated roles and education from the existing portfolio.",
        ],
        sources: [`${HOME}/about/notable.md`],
        actions: [{ label: "open record", run: "open notable" }],
        trace,
      };
    case "skills":
      return {
        intent, entity: "skills", smalltalk: false,
        body: [
          "no percentage bars — every tool points at the work:",
          `· monitoring & operations: ${profile.stack.slice(0, 3).join(" · ")} · 24/7 NOC shift work`,
          `· cloud & infrastructure: ${profile.stack.slice(3, 7).join(" · ")}`,
          `· automation & tooling: ${profile.stack.slice(7).join(" · ")}`,
        ],
        sources: [`${HOME}/about/README.md`, `${dirOf(projects[0])}/README.md`],
        actions: [{ label: "open GoInfra", run: "open goinfra" }],
        trace,
      };
    case "download":
      if (entity === "resume" || /resume|cv/.test(r))
        return {
          intent: "resume", entity: "resume", smalltalk: false,
          body: ["the CV opens at ~/about/resume.pdf — with its own download button."],
          sources: [`${HOME}/about/resume.pdf`],
          actions: [{ label: "open resume", run: "open resume" }],
          trace,
        };
      return small(["download what? the only document here is the CV at ~/about/resume.pdf."], [{ label: "notable", run: "open notable" }]);
    case "location": {
      const cwd = ctx.cwd;
      const proj = projects.find((p) => cwd === dirOf(p) || cwd.startsWith(dirOf(p) + "/"));
      if (proj)
        return {
          intent, entity: proj.slug, smalltalk: false,
          body: [`you're inside ${proj.name} — ${proj.blurb}`, `stack: ${proj.stack.join(" · ")}`, "ask “why was it built?” or “show the evidence” for more."],
          sources: [`${dirOf(proj)}/README.md`],
          actions: [{ label: `open ${proj.slug}`, run: `open ${proj.slug}` }],
          trace,
        };
      return small([`you're at ${cwd.replace(HOME, "~")} — ${cwd === HOME ? "the workstation root. projects/, research/, oss/, about/ live here." : "browse with the file tree, or ask me to open something specific."} try “where should I start?”`]);
    }
    case "github": {
      const g = gh as { repoCount: number; stars: { stars: number }[] };
      return {
        intent, entity: "github", smalltalk: false,
        body: [
          `github.com/${profile.handle} — ${g.repoCount} public repos, ${g.stars.length} with stars.`,
          "no merged upstream PRs are published here; public repos are indexed under ~/oss.",
        ],
        sources: [`${HOME}/oss/repositories.md`, `${HOME}/contact.json`],
        actions: [{ label: "open OSS", run: "open oss" }],
        trace,
      };
    }
    case "open": {
      if (!entity)
        return small(["open what? try “open goinfra”, “open the notes”, or “open oss”."]);
      if (entity === "notable") {
        if (/\bopen\b/.test(r))
          return { intent, entity, smalltalk: false, body: ["opening the dated record — roles and education."], sources: [`${HOME}/about/notable.md`], actions: [{ label: "open notable", run: "open notable" }], trace };
        return answer("competitions", ctx);
      }
      // "open resume" / "open contact" are navigation, not a request for contact copy.
      const p = src ? [`opening ${src.replace(HOME, "~")}`] : ["opening."];
      return { intent, entity, smalltalk: false, body: p, sources: src ? [src] : [], actions: src ? [{ label: `open ${entity}`, run: `open ${entity}` }] : [], trace };
    }
    case "research":
      return {
        intent, entity: "learning", smalltalk: false,
        body: [
          "there is no published paper in this portfolio — the research lane is honest learning notes.",
          paper.title,
          `${paper.venue} · ${paper.note}`,
          `evaluation log: ${researchEval.metrics.map((m) => `${m.label} ${m.value}`).join(" · ")}`,
        ],
        sources: [`${HOME}/research/learning/README.md`, `${HOME}/research/learning/details/evaluation.log`],
        actions: [{ label: "open notes", run: "open learning" }, { label: "homelab", run: "open homelab" }],
        trace,
      };
    case "results": {
      if (entity && entity !== "learning" && entity !== "homelab") {
        const p = getProject(entity);
        if (p && p.evidence.length)
          return { intent, entity, smalltalk: false, body: [`${p.name} — evidence:`, ...p.evidence.map((e) => `· ${e}`)], sources: src ? [src] : [], actions: src ? [{ label: `open ${p.slug}`, run: `open ${p.slug}` }] : [], trace };
      }
      return {
        intent, entity: "learning", smalltalk: false,
        body: [
          "no benchmark numbers are claimed here.",
          "GoInfra and the Ansible/Zabbix deployment have concrete architecture evidence in their READMEs.",
          "the learning log records direction, not fabricated evaluation scores.",
        ],
        sources: [`${HOME}/research/learning/details/evaluation.log`, `${dirOf(projects[0])}/README.md`],
        actions: [{ label: "open eval log", run: "open learning" }],
        trace,
      };
    }
    case "oss":
      return {
        intent, entity: "oss", smalltalk: false,
        body: [ossNote, "public repos:", ...projects.map((p) => `· ${p.repo}`)],
        sources: [`${HOME}/oss/repositories.md`],
        actions: [{ label: "open OSS", run: "open oss" }],
        trace,
      };
    case "oss-detail": {
      const hit = prs.find((p) => r.includes(p.repo.split("/")[1].toLowerCase()));
      if (hit)
        return {
          intent, entity: "oss", smalltalk: false,
          body: [`${hit.repo} — ${hit.title}`, `${hit.state}. ${hit.note}`, hit.url],
          sources: [`${HOME}/oss/${hit.state}/${hit.repo.split("/")[1].toLowerCase()}-${hit.url.split("/").pop()}.md`],
          actions: [{ label: "open in OSS", run: "open oss" }],
          trace,
        };
      return answer("oss", ctx);
    }
    case "stack": {
      if (entity && getProject(entity)) {
        const p = getProject(entity)!;
        return { intent, entity, smalltalk: false, body: [`${p.name} stack: ${p.stack.join(" · ")}`, `status: ${p.status}`], sources: src ? [src] : [], actions: [], trace };
      }
      return {
        intent, entity, smalltalk: false,
        body: [
          "no percentage bars — every tool points at proof:",
          `· monitoring & operations: ${profile.stack.slice(0, 3).join(" · ")} → Zen Networks NOC shift, sysadmin project`,
          `· cloud & infrastructure: ${profile.stack.slice(3, 7).join(" · ")} → GoInfra, automated infrastructure`,
          `· automation & tooling: ${profile.stack.slice(7).join(" · ")} → homelab notes, workstation`,
        ],
        sources: [`${HOME}/about/README.md`, `${dirOf(projects[0])}/README.md`],
        actions: [],
        trace,
      };
    }
    case "ml-list":
      return {
        intent, entity, smalltalk: false,
        body: [
          "there is no ML shelf in this portfolio — no model or paper is claimed.",
          "the indexed work is systems-shaped: GoInfra, Ansible/Zabbix automation, and this workstation. ask about skills or learning notes instead.",
        ],
        sources: [`${HOME}/about/README.md`, `${HOME}/research/learning/README.md`],
        actions: [{ label: "skills", run: "what skills are on record?" }, { label: "learning", run: "open learning" }],
        trace,
      };
    case "projects-list":
      return projectsListAnswer();
    case "why":
    case "project": {
      const p = entity ? getProject(entity) : null;
      if (!p) {
        if (entity === "learning" || entity === "homelab") return answer("show me the notes", ctx);
        if (entity === "oss") return answer("open source", ctx);
        if (entity === "notable" || entity === "education" || entity === "experience") return answer("competitions", ctx);
        return projectsListAnswer();
      }
      const body = intent === "why"
        ? [`${p.name} — why it exists:`, p.motivation ?? p.blurb, ...p.evidence.slice(0, 3).map((e) => `· ${e}`)]
        : [`${p.name} (${p.period})`, p.blurb, ...(p.lane ? ["my lane:", ...p.lane.map((l) => `· ${l}`)] : []), ...p.evidence.slice(0, 3).map((e) => `· ${e}`), `stack: ${p.stack.join(" · ")}`];
      return {
        intent, entity, smalltalk: false, body,
        sources: [`${dirOf(p)}/README.md`],
        actions: [{ label: `open ${p.slug}`, run: `open ${p.slug}` }],
        trace,
      };
    }
    default: {
      const near: string[] = [];
      for (const t of tokens) {
        if (t.length < 4) continue;
        for (const e of ENTITIES)
          for (const a of e.aliases) {
            if (!a.includes(" ") && levenshtein(t, a) === 3 && !near.includes(e.id) && !allEntities.includes(e.id)) near.push(e.id);
          }
        if (near.length >= 3) break;
      }
      const hint = near.length ? ` did you mean ${near.slice(0, 3).join(", ")}?` : "";
      return {
        intent: "unknown", entity, smalltalk: false,
        body: [pick(V.unknownLead) + hint, "I know: projects, learning notes, work history, skills, resume, contact."],
        sources: [],
        actions: [
          { label: "GoInfra", run: "open goinfra" },
          { label: "learning", run: "show me the notes" },
          { label: "about", run: "who is Ismail?" },
        ],
        trace,
      };
    }
  }
}

function pixelLabel(): string {
  return "hardware, software and tools from the desk and the NOC shift";
}
