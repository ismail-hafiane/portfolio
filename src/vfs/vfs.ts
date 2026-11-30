// VFS — one virtual filesystem. Explorer, terminal, finder, buffers,
// assistant context and navigation ALL read these nodes.
import { profile } from "@/content/profile";
import { aboutReadme, notableBody } from "@/content/about";
import { dirOf, projects, type Project } from "@/content/projects";
import { paper, pixelOverPaper, researchEval } from "@/content/research";
import { prs } from "@/content/oss";

export type VKind =
  | "dir" | "markdown" | "json" | "log" | "code"
  | "table" | "pdf" | "image" | "contact" | "calendar";

export interface VNode {
  path: string;
  name: string;
  kind: VKind;
  title?: string;
  body?: string[];
  meta?: Record<string, string>;
  link?: string;
  children?: VNode[];
  searchTerms?: string;
}

export const HOME = "/home/ismail";

const md = (path: string, name: string, title: string, body: string[], extra?: Partial<VNode>): VNode => ({
  path, name, kind: "markdown", title, body, ...extra,
});
const dir = (path: string, name: string, children: VNode[], extra?: Partial<VNode>): VNode => ({
  path, name, kind: "dir", children, ...extra,
});

const actions = (p: Pick<Project, "links" | "upstream" | "repo">): Record<string, string> => {
  const out: Record<string, string> = { repo: p.repo };
  if (p.links.github) out.github = p.links.github;
  else out.private = "private source";
  if (p.links.demo) out.demo = p.links.demo;
  if (p.links.arxiv) out.arxiv = p.links.arxiv;
  if (p.links.doi) out.doi = p.links.doi;
  if (p.upstream) out.upstream = `https://github.com/${p.upstream}`;
  return out;
};

function projectReadme(p: Project): VNode {
  const base = dirOf(p);
  const roleLine =
    p.kind === "team" ? `team project · ${p.status}` : p.status;
  const body = [
    `# ${p.name}`, ``, roleLine, ``, p.blurb, ``,
    ...(p.lane ? [`## my contribution`, ...p.lane.map((r) => `· ${r}`), ``] : []),
    ...(p.evidence.length ? [`## evidence`, ...p.evidence.map((e) => `· ${e}`), ``] : []),
    ...(p.motivation ? [`## why`, p.motivation, ``] : []),
    ...(p.visibility === "private" ? [`private source — described here, no public repo button.`, ``] : []),
    `## stack`, p.stack.join(" · "),
  ];
  return md(`${base}/README.md`, "README.md", p.name, body, {
    searchTerms: `${p.slug} ${p.name} ${p.repo} ${p.stack.join(" ")}`,
    meta: actions(p),
  });
}

function projectDir(p: Project, details: VNode[] = []): VNode {
  const base = dirOf(p);
  return dir(base, p.slug, [projectReadme(p), ...(details.length ? [dir(`${base}/details`, "details", details)] : [])]);
}

const wsDetails: VNode[] = [
  md(`${HOME}/projects/ismail-workstation/details/architecture.md`, "architecture.md", "workstation architecture", [
    `# architecture`, ``,
    `system layer: boot · greeter · Waybar · desktop workspaces · app window · pet · audio · settings`, ``,
    `workstation layer: Explorer · Yazi-style browser · preview · buffers · right utility dock · terminal · finder · Agent`, ``,
    `VFS: one source of truth — paths, dirs, files, project content, notes, OSS entries.`, ``,
    `terminal: xterm renderer + safe client-side interpreter; independent session cwd/history/scrollback.`, ``,
    `agent: deterministic intent/entity engine over the VFS/content index; no remote model.`, ``,
    `deploy: static-friendly Next.js, no persistent backend.`,
  ], { searchTerms: "workstation architecture vfs terminal agent system" }),
];

const goinfraDetails: VNode[] = [
  md(`${HOME}/projects/goinfra/details/architecture.md`, "architecture.md", "goinfra architecture", [
    `# architecture`, ``,
    `HTTP → infra-server (Nginx load balancer + Prometheus + Grafana)`, ``,
    `app-server: Go app1 :8080 · Go app2 :8081`, ``,
    `db-server: PostgreSQL :5432`, ``,
    `local: docker compose up --build -d`,
  ], { searchTerms: "goinfra nginx prometheus grafana postgres docker" }),
];

const sysadminDetails: VNode[] = [
  md(`${HOME}/projects/sysadmin-infra-project/details/architecture.md`, "architecture.md", "sysadmin infra architecture", [
    `# architecture`, ``,
    `ansible-playbook -i inventory/hosts.ini site.yml`, ``,
    `app-server: Docker, Nginx :80, Portainer :9000, Zabbix Agent 2 :10050`, ``,
    `monitoring-server: MySQL 8.0, Zabbix Server 7.0 :10051, Zabbix Frontend :8080`,
  ], { searchTerms: "ansible zabbix azure docker nginx" }),
];

const bySlug = (s: string) => projects.find((p) => p.slug === s)!;
const goinfra = bySlug("goinfra");
const sysadmin = bySlug("sysadmin-infra-project");
const ws = bySlug("ismail-workstation");
const collabs = projects.filter((p) => p.bucket === "collaborations");
const practiceBy = (t: "ml" | "software" | "early") => projects.filter((p) => p.bucket === "practice" && p.track === t);

const projectsDir: VNode = dir(`${HOME}/projects`, "projects", [
  projectDir(goinfra, goinfraDetails),
  projectDir(sysadmin, sysadminDetails),
  projectDir(ws, wsDetails),
  ...(collabs.length ? [dir(`${HOME}/projects/collaborations`, "collaborations", collabs.map((p) => projectDir(p)))] : []),
  ...(practiceBy("ml").length || practiceBy("software").length || practiceBy("early").length
    ? [dir(`${HOME}/projects/practice`, "practice", [
        dir(`${HOME}/projects/practice/ml`, "ml", practiceBy("ml").map((p) => projectDir(p))),
        dir(`${HOME}/projects/practice/software`, "software", practiceBy("software").map((p) => projectDir(p))),
        dir(`${HOME}/projects/practice/early`, "early", practiceBy("early").map((p) => projectDir(p))),
      ])]
    : []),
]);

const researchDir: VNode = dir(`${HOME}/research`, "research", [
  dir(`${HOME}/research/learning`, "learning", [
    md(`${HOME}/research/learning/README.md`, "README.md", paper.title, [
      `# ${paper.title}`, ``, `${paper.venue}`, ``, paper.note, ``,
      `## context`, paper.relationship, ``,
      `## stack in play`, ...paper.iceArch, ``,
      `## direction`, ...paper.findings,
    ], { searchTerms: "rhcsa homelab devops linux learning" }),
    dir(`${HOME}/research/learning/details`, "details", [
      md(`${HOME}/research/learning/details/evaluation.log`, "evaluation.log", researchEval.name, [
        `run  ${researchEval.slug}`, `date ${researchEval.date}`, ``,
        `H: ${researchEval.hypothesis}`, `setup: ${researchEval.setup}`, ``,
        ...researchEval.metrics.map((m) => `     ${m.label.padEnd(16)} ${m.value}`), ``,
        ...researchEval.detail, ``,
        `→ ${researchEval.result}`, ``, `artifact: ${researchEval.artifact}`,
      ], { searchTerms: "learning rhcsa homelab" }),
    ]),
  ]),
  dir(`${HOME}/research/homelab`, "homelab", [
    md(`${HOME}/research/homelab/README.md`, "README.md", pixelOverPaper.title, [
      `# ${pixelOverPaper.title}`, ``, pixelOverPaper.venueLine, ``, pixelOverPaper.about, ``,
      `## what is practiced`, ...pixelOverPaper.studied,
    ], { searchTerms: "homelab rhcsa docker bash uses" }),
  ]),
]);

const prNode = (repo: string, title: string, url: string, state: string, note: string, n: string): VNode => {
  const id = url.split("/").pop() ?? n;
  return md(`${HOME}/oss/${state}/${repo.split("/")[1].toLowerCase()}-${id}.md`, `${repo.split("/")[1].toLowerCase()}-${id}.md`,
    `${repo} #${id} — ${title}`, [`# ${title}`, ``, `${repo} · ${state}`, ``, note, ``, url],
    { searchTerms: `${repo} ${title} pr ${id}`, meta: { repo, state, github: url } });
};

const ossDir: VNode = dir(`${HOME}/oss`, "oss", [
  md(`${HOME}/oss/repositories.md`, "repositories.md", "tracked repositories",
    [`# repositories`, ``, `public github: github.com/ismail-hafiane`, ``, `no upstream pull-request record is published in this portfolio yet.`, ``,
      `· ismail-hafiane/goinfra`, `· ismail-hafiane/sysadmin-infra-project`, `· ismail-hafiane/portfolio`],
    { searchTerms: "oss repos repositories github" }),
  dir(`${HOME}/oss/merged`, "merged", prs.filter((p) => p.state === "merged").map((p, i) => prNode(p.repo, p.title, p.url, "merged", p.note, `m${i}`))),
  dir(`${HOME}/oss/open`, "open", prs.filter((p) => p.state === "open").map((p, i) => prNode(p.repo, p.title, p.url, "open", p.note, `o${i}`))),
]);

const aboutDir: VNode = dir(`${HOME}/about`, "about", [
  md(`${HOME}/about/README.md`, "README.md", "about ismail", aboutReadme,
    { searchTerms: "about ismail hafiane who background education noc morocco" }),
  md(`${HOME}/about/notable.md`, "notable.md", "notable — education and roles", notableBody,
    { searchTerms: "notable career zen networks elavi ofppt estem zabbix" }),
  { path: `${HOME}/about/resume.pdf`, name: "resume.pdf", kind: "pdf", title: "Ismail Hafiane — CV", link: "/about/resume.pdf", body: ["CV from the existing portfolio (Ismail-Hafiane-CV.pdf).", "open to view · download to save."] },
]);

export const ROOT: VNode = dir(HOME, "ismail", [aboutDir, projectsDir, researchDir, ossDir,
  { path: `${HOME}/contact.json`, name: "contact.json", kind: "contact", title: "contact",
    body: [`{`, `  "github": "${profile.links.github}",`, `  "linkedin": "${profile.links.linkedin}",`,
      `  "email": "ismail.hafiane.it@gmail.com"`, `}`] },
]);

export function findNode(path: string, root: VNode = ROOT): VNode | null {
  if (root.path === path) return root;
  for (const c of root.children ?? []) {
    const hit = findNode(path, c);
    if (hit) return hit;
  }
  return null;
}

export function resolvePath(cwd: string, arg?: string): string {
  if (!arg || arg === "~") return HOME;
  if (arg === ".") return cwd;
  if (arg === "..") {
    if (cwd === HOME) return HOME;
    const i = cwd.lastIndexOf("/");
    return i <= 0 ? HOME : cwd.slice(0, i);
  }
  let p = arg.startsWith("~/") ? HOME + arg.slice(1) : arg.startsWith("/") ? arg : cwd === HOME ? `${HOME}/${arg}` : `${cwd}/${arg}`;
  p = p.replace(/\/$/, "");
  if (!findNode(p)) {
    const leaf = p.split("/").pop()!.toLowerCase();
    const hit = flatten().find((n) => n.name.toLowerCase() === leaf || n.path.split("/").pop()!.toLowerCase() === leaf);
    if (hit) return hit.path;
  }
  return p;
}

export function listDir(path: string): VNode[] {
  return findNode(path)?.children ?? [];
}

export function flatten(root: VNode = ROOT, acc: VNode[] = []): VNode[] {
  acc.push(root);
  for (const c of root.children ?? []) flatten(c, acc);
  return acc;
}

export function searchVfs(q: string): VNode[] {
  const needle = q.toLowerCase();
  if (!needle) return [];
  return flatten().filter((n) =>
    n.path !== HOME &&
    (n.name.toLowerCase().includes(needle) || (n.title ?? "").toLowerCase().includes(needle) || (n.searchTerms ?? "").toLowerCase().includes(needle) ||
      (n.body ?? []).join("\n").toLowerCase().includes(needle)),
  ).slice(0, 30);
}

export const shortPath = (p: string) => p.replace(HOME, "~");
