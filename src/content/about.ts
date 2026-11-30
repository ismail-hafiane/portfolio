// ~/about/ content — taken from the existing Ismail Hafiane portfolio files.
// Rules: no fabricated dates/roles/results; ambiguous → omitted.

export const aboutReadme: string[] = [
  `# Ismail Hafiane`,
  ``,
  `NOC Analyst (N1) · Morocco.`,
  ``,
  `Ismail Hafiane is a 23-year-old NOC Analyst based in Morocco. Driven by a deep curiosity for how networks and systems operate under the hood, he is currently building his expertise in infrastructure monitoring and incident management at Zen Networks Inc., working across AWS, OCI, and Outscale.`,
  ``,
  `Beyond his daily shift, Ismail is a strong believer in continuous learning and the open-source mindset. He spends his free time breaking and fixing things in his homelab, preparing for his RHCSA, and automating repetitive tasks with Bash.`,
  ``,
  `His ultimate vision? To evolve from NOC and SysAdmin roles into a fully-fledged Cloud Security Engineer, building infrastructure that is both resilient and secure.`,
  ``,
  `## what i work on`,
  `· 24/7 monitoring and incident management`,
  `· cloud support across AWS, OCI, and Outscale`,
  `· Linux, networking, and homelab practice`,
  `· Bash automation of repetitive tasks`,
  ``,
  `## how i work`,
  `· shift work in a NOC — tickets, dashboards, and incident follow-through`,
  `· continuous learning and an open-source mindset`,
  `· break and fix things in a homelab; automate with Bash`,
  ``,
  `## current direction`,
  `· preparing for RHCSA`,
  `· status: open to work (NOC / SysAdmin / Cloud Support)`,
  `· target → Cloud Engineer / Cloud Security Engineer`,
  ``,
  `## education`,
  `· Bac+2 in Digital Infrastructure, Systems & Networks (OFPPT, Settat) — 2023–2025`,
  `· Licence in Computer Systems & Networks Engineering (ESTEM) — 2025–Now`,
  ``,
  `## skills`,
  `· Monitoring & Operations: Zabbix, Centreon, Grafana, EasyVista (ITSM), ITIL v4 (notions), 24/7 shift work`,
  `· Cloud & Infrastructure: AWS, OCI, Outscale (OTS), VMware, cloud monitoring`,
  `· Systems & Networking: Linux (RHEL, CentOS, Ubuntu, Debian), Windows Server, Active Directory, TCP/IP, DNS, DHCP, VPN, SSL/TLS, LAN/Wi-Fi support`,
  `· Tools & Automation: Git & GitHub, Bash scripting, Docker, Jenkins, Go, SSH`,
  `· Web & Databases: Nginx, Apache, PostgreSQL, SQL Server`,
  `· Currently learning: RHCSA, DevOps fundamentals, Homelab`,
  `· Languages: Arabic (native), French (B2), English (B1)`,
  ``,
  `## uses`,
  `· Hardware: laptop for tickets and labs; second screen for dashboards and documentation; USB-C hub + wired headset for 24/7 shifts`,
  `· Software: Linux (primary) / Windows when needed; VS Code + terminal (JetBrains Mono); Firefox / Chrome for cloud consoles`,
  `· Tools: Zabbix, Centreon, EasyVista, cloud consoles (AWS, OCI, Outscale); Git, GitHub, Bash, SSH; homelab VMs for RHCSA and Docker practice`,
  ``,
  `## elsewhere`,
  `· github.com/ismail-hafiane`,
  `· linkedin.com/in/ismailhafiane7`,
  `· ismail.hafiane.it@gmail.com`,
  `· detailed record — [[/home/ismail/about/notable.md|notable.md]]`,
  `· resume — [[/home/ismail/about/resume.pdf|resume.pdf]]`,
];

/** one notable entry: anchor id, heading, body lines (may contain [[path|label]] links) */
export interface NotableEntry {
  id: string;
  kind: string;
  body: string[];
}

export const notable: NotableEntry[] = [
  {
    id: "ev-zabbix",
    kind: "operations · 2026–Now",
    body: [
      `## 24/7 cloud incident management`,
      `24/7 cloud incident management (AWS, OCI, Outscale) & Zabbix 7.2 deployment.`,
    ],
  },
  {
    id: "ev-estem",
    kind: "education · 2025–Now",
    body: [
      `## Licence — Computer Systems & Networks Engineering`,
      `Licence in Computer Systems & Networks Engineering (ESTEM).`,
    ],
  },
  {
    id: "ev-zen",
    kind: "experience · 2025-Nov",
    body: [
      `## Zen Networks Inc. — NOC Analyst N1`,
      `Joined Zen Networks Inc. as NOC Analyst N1 (Casablanca). Monitoring and incident management across AWS, OCI, and Outscale.`,
    ],
  },
  {
    id: "ev-elavi",
    kind: "experience · 2025-Jul",
    body: [
      `## ELAVI — IT Technician internship`,
      `IT Technician internship at ELAVI — N1 user support & LAN/Wi-Fi incidents.`,
    ],
  },
  {
    id: "ev-ofppt",
    kind: "education · 2023–2025",
    body: [
      `## Bac+2 Digital Infrastructure, Systems & Networks`,
      `Graduated Bac+2 in Digital Infrastructure, Systems & Networks (OFPPT, Settat).`,
    ],
  },
];

export const notableBody: string[] = [
  `# notable`,
  ``,
  `execution history from the existing portfolio — education and roles, newest first.`,
  ``,
  ...notable.flatMap((e) => [`@@${e.id}`, e.body[0], e.kind, ...e.body.slice(1), ``]),
];
