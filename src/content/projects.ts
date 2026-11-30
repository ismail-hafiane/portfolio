// Projects — from Ismail's public GitHub (linked in the existing portfolio)
// plus this workstation. No invented products.
export interface Project {
  slug: string;
  name: string;
  bucket: "projects" | "collaborations" | "practice" | "systems";
  track?: "ml" | "software" | "early";
  repo: string;
  upstream?: string;
  kind: "solo" | "team" | "practice";
  domain: "AI/ML" | "RESEARCH" | "SOFTWARE" | "SYSTEMS";
  modifier?: "TEAM" | "OSS";
  recognition?: Recognition[];
  visibility: "public" | "private";
  period: string;
  status: string;
  blurb: string;
  stack: string[];
  links: { github?: string; demo?: string; arxiv?: string; doi?: string };
  lane?: string[];
  evidence: string[];
  motivation?: string;
}

export interface Recognition {
  type: "competition" | "publication" | "presentation" | "award" | "program";
  name: string;
  stage?: string;
  year?: number;
  target?: string;
}

export const dirOf = (p: Project): string => {
  const H = "/home/ismail";
  if (p.bucket === "projects") return `${H}/projects/${p.slug}`;
  if (p.bucket === "systems") return `${H}/projects/systems/${p.slug}`;
  if (p.bucket === "collaborations") return `${H}/projects/collaborations/${p.slug}`;
  return `${H}/projects/practice/${p.track ?? "software"}/${p.slug}`;
};

export const projects: Project[] = [
  {
    slug: "goinfra",
    domain: "SYSTEMS",
    name: "GoInfra",
    bucket: "projects",
    repo: "ismail-hafiane/goinfra",
    kind: "solo",
    visibility: "public",
    period: "Jun 2026",
    status: "complete · public",
    blurb:
      "Production-grade web server built with Go, PostgreSQL, Nginx, Docker & Prometheus/Grafana — deployed across 3 VMware VMs.",
    stack: ["Go", "PostgreSQL", "Nginx", "Docker", "Prometheus", "Grafana", "VMware", "GitHub Actions"],
    links: { github: "https://github.com/ismail-hafiane/goinfra" },
    evidence: [
      "REST API with Go native net/http; PostgreSQL with pgx connection pooling.",
      "Nginx load balancing across 2 Go instances; Prometheus metrics (requests/sec, latency, errors); Grafana NOC dashboard.",
      "Docker multi-stage builds (~15MB image); GitHub Actions CI/CD; production deployment on 3 VMware VMs (app-server, db-server, infra-server).",
    ],
    motivation:
      "Practice production-shaped infrastructure: reverse proxy, database, monitoring, and CI/CD as one stack.",
  },
  {
    slug: "sysadmin-infra-project",
    domain: "SYSTEMS",
    name: "Automated Infrastructure — Ansible + Docker + Zabbix on Azure",
    bucket: "projects",
    repo: "ismail-hafiane/sysadmin-infra-project",
    kind: "solo",
    visibility: "public",
    period: "Jun 2026",
    status: "complete · public",
    blurb:
      "End-to-end automated infrastructure deployment on Azure using Infrastructure as Code. The entire stack is deployed with a single Ansible command — zero manual intervention.",
    stack: ["Ansible", "Docker", "Docker Compose", "Zabbix 7.0", "MySQL 8.0", "Nginx", "Azure", "Ubuntu 24.04"],
    links: { github: "https://github.com/ismail-hafiane/sysadmin-infra-project" },
    evidence: [
      "app-server: Docker + Docker Compose, Nginx (port 80), Portainer (port 9000), Zabbix Agent 2 (port 10050).",
      "monitoring-server: MySQL 8.0, Zabbix Server 7.0 (port 10051), Zabbix Frontend (port 8080).",
      "Monitored hosts: app-server — 70+ metrics, 15 graphs (CPU, RAM, network, disk); Zabbix server self-monitored.",
    ],
    motivation:
      "Deploy monitoring the way a NOC actually uses it — Ansible roles, Docker healthchecks, and Zabbix on Azure VMs.",
  },
  {
    slug: "ismail-workstation",
    domain: "SOFTWARE",
    name: "ismail workstation",
    bucket: "projects",
    repo: "ismail-hafiane/portfolio",
    kind: "solo",
    visibility: "public",
    period: "Nov 2026 — Present",
    status: "active · this site",
    blurb:
      "This portfolio is itself a project: a browser-based personal Linux workstation rather than a scrolling collection of project cards. Explorer, terminal, finder, buffers, the local assistant, and project navigation all resolve the same virtual filesystem.",
    stack: ["Next.js", "TypeScript", "xterm.js", "Zustand", "d3-force"],
    links: { github: "https://github.com/ismail-hafiane/portfolio" },
    evidence: [
      "System layers: boot/greeter → desktop workspaces → workstation app → one VFS.",
      "The terminal is an xterm frontend over a controlled interpreter on the same VFS the graphical browser uses.",
      "The local assistant uses no LLM or server — deterministic matching over structured portfolio data.",
    ],
    motivation:
      "A resume lists roles; a workstation lets you interrogate them — same objects through a browser, a shell, a finder, and an agent.",
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
