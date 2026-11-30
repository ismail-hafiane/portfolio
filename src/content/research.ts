// Learning notes from the existing portfolio (RHCSA, homelab, DevOps).
// There is no published paper in the source files.
export const paper = {
  title: "Currently learning — RHCSA, DevOps fundamentals, homelab",
  venue: "homelab / self-study",
  id: "",
  url: "",
  note: "Ismail spends free time breaking and fixing things in his homelab, preparing for RHCSA, and automating repetitive tasks with Bash. Currently learning: RHCSA, DevOps fundamentals, Homelab.",
  relationship:
    "Not a publication — a learning shelf so the workstation still has a research/notes tree. Claims stay limited to the original portfolio.",
  iceArch: [
    "· Linux (RHEL, CentOS, Ubuntu, Debian) as the daily systems lane",
    "· Homelab VMs for RHCSA and Docker practice",
    "· Monitoring stack already in production work: Zabbix, Centreon, Grafana",
  ],
  findings: [
    "· Target path: NOC / SysAdmin → Cloud Engineer / Cloud Security Engineer",
    "· Status: open to work (NOC / SysAdmin / Cloud Support)",
  ],
};

export const pixelOverPaper = {
  title: "Homelab notes",
  venueLine: "personal lab · RHCSA practice",
  about:
    "Hardware, software and tools from the desk and the NOC shift: Linux primary, VS Code + terminal, Zabbix, Centreon, EasyVista, cloud consoles (AWS, OCI, Outscale), Git, GitHub, Bash, SSH, homelab VMs.",
  team: "solo",
  studied: [
    "· RHCSA preparation",
    "· Docker practice in the homelab",
    "· Bash automation of repetitive tasks",
  ],
};

export const researchEval = {
  slug: "learning-log",
  name: "learning log",
  date: "2026",
  hypothesis: "Continuous homelab practice plus RHCSA study supports the move from NOC toward cloud/security engineering.",
  setup: "Homelab VMs · Linux · Docker · Bash · monitoring tools already used on shift",
  metrics: [
    { label: "uptime", value: "1+ year in IT" },
    { label: "shift", value: "24/7 NOC" },
    { label: "clouds", value: "AWS · OCI · Outscale" },
  ],
  detail: [
    "source: existing portfolio about + uses pages.",
    "no fabricated evaluation numbers.",
  ],
  result: "Recorded as learning notes, not as a paper.",
  artifact: "~/research/learning/README.md",
};
