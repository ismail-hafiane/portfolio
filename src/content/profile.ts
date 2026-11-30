// Single source of truth for identity. Edit here; UI reads from this file.
export const profile = {
  name: "Ismail Hafiane",
  handle: "ismail",
  host: "terminal",
  location: "Morocco",
  tagline: "NOC Analyst | Cloud Enthusiast | Morocco",
  aboutLong: [
    "Ismail Hafiane is a 23-year-old NOC Analyst based in Morocco. Driven by a deep curiosity for how networks and systems operate under the hood, he is currently building his expertise in infrastructure monitoring and incident management at Zen Networks Inc., working across AWS, OCI, and Outscale.",
    "Beyond his daily shift, Ismail is a strong believer in continuous learning and the open-source mindset. He spends his free time breaking and fixing things in his homelab, preparing for his RHCSA, and automating repetitive tasks with Bash.",
    "His ultimate vision? To evolve from NOC and SysAdmin roles into a fully-fledged Cloud Security Engineer, building infrastructure that is both resilient and secure.",
  ],
  education: {
    school: "OFPPT Settat · ESTEM",
    degree: "Bac+2 Digital Infrastructure, Systems & Networks · Licence in Computer Systems & Networks Engineering",
    expected: "in progress",
    cgpa: "",
  },
  links: {
    github: "https://github.com/ismail-hafiane",
    linkedin: "https://www.linkedin.com/in/ismailhafiane7",
    email: "mailto:ismail.hafiane.it@gmail.com",
  },
  status: {
    branch: "main",
    editor: "vscode",
    os: "Linux",
  },
  stack: [
    "Zabbix",
    "Centreon",
    "Grafana",
    "AWS",
    "OCI",
    "Outscale",
    "Linux",
    "Bash",
    "Docker",
    "Git",
  ],
  interests: ["NOC", "SysAdmin", "Cloud Support", "Linux", "Networking", "Homelab", "RHCSA"],
} as const;

export type Profile = typeof profile;
