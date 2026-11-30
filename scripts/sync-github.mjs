// Regenerates src/generated/github.json from public GitHub API data.
// Authoring-time only: builds ship the committed JSON and never call GitHub.
import { writeFileSync } from "node:fs";

const OWNER = "ismail-hafiane";
const API = "https://api.github.com";
const OUT = new URL("../src/generated/github.json", import.meta.url);
const HEADERS = {
  "User-Agent": "ismail-workstation-sync",
  Accept: "application/vnd.github+json, application/vnd.github.symmetra-preview+json",
};

async function api(path, fallback) {
  try {
    const res = await fetch(`${API}${path}`, { headers: HEADERS });
    if (!res.ok) throw new Error(`${path}: ${res.status} ${res.statusText}`);
    return await res.json();
  } catch (err) {
    console.warn(`sync-github: ${err instanceof Error ? err.message : String(err)}`);
    return fallback;
  }
}

const day = (d) => d.toISOString().slice(0, 10);
const ymd = (s) => (s ? s.slice(0, 10) : "");

// GitHub's unauthenticated REST API does not expose contribution days.
// We derive a small, honest activity heatmap from public repo push dates.
function contributionWeeks(repos, today = new Date()) {
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  end.setUTCDate(end.getUTCDate() + (6 - end.getUTCDay()));
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (53 * 7 - 1));

  const counts = new Map();
  for (const r of repos) {
    for (const stamp of [ymd(r.created_at), ymd(r.pushed_at)]) {
      if (!stamp) continue;
      counts.set(stamp, (counts.get(stamp) ?? 0) + 1);
    }
  }

  const weeks = [];
  let total = 0;
  for (let w = 0; w < 53; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + w * 7 + d);
      const key = day(date);
      const count = counts.get(key) ?? 0;
      total += count;
      week.push({ date: key, count });
    }
    weeks.push(week);
  }
  return { total, weeks };
}

const [user, repos, mergedSearch, openSearch] = await Promise.all([
  api(`/users/${OWNER}`, { public_repos: 0 }),
  api(`/users/${OWNER}/repos?per_page=100&sort=updated&type=owner`, []),
  api(`/search/issues?q=author%3A${OWNER}+is%3Apr+is%3Amerged&per_page=100`, { total_count: 0, items: [] }),
  api(`/search/issues?q=author%3A${OWNER}+is%3Apr+is%3Aopen&per_page=100`, { total_count: 0, items: [] }),
]);

const repoList = Array.isArray(repos) ? repos : [];
const toPr = (i) => ({
  title: i.title,
  repo: i.repository_url ? i.repository_url.split("/").slice(-2).join("/") : "",
  url: i.html_url,
});
const merged = (mergedSearch.items ?? []).map(toPr);
const open = (openSearch.items ?? []).map(toPr);

const stars = repoList
  .filter((r) => r.stargazers_count > 0)
  .sort((a, b) => b.stargazers_count - a.stargazers_count)
  .slice(0, 8)
  .map((r) => ({ repo: r.full_name, stars: r.stargazers_count }));

const repoEntries = await Promise.all(repoList.map(async (r) => {
  const [tags, release] = await Promise.all([
    api(`/repos/${r.full_name}/tags?per_page=100`, []),
    api(`/repos/${r.full_name}/releases/latest`, null),
  ]);
  return [r.full_name, {
    repo: r.full_name,
    fork: !!r.fork,
    upstream: r.parent?.full_name ?? null,
    stars: r.stargazers_count ?? 0,
    forks: r.forks_count ?? 0,
    language: r.language ?? null,
    license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : null,
    topics: r.topics ?? [],
    created: ymd(r.created_at),
    pushed: ymd(r.pushed_at),
    homepage: r.homepage || null,
    archived: !!r.archived,
    tags: Array.isArray(tags) ? tags.length : 0,
    release: release?.tag_name ?? null,
    url: r.html_url,
  }];
}));

const snapshot = {
  syncedAt: day(new Date()),
  source: `public GitHub API: ${OWNER}`,
  repoCount: user.public_repos ?? repoList.length,
  stars,
  mergedPRs: mergedSearch.total_count ?? merged.length,
  openPRs: openSearch.total_count ?? open.length,
  merged,
  open,
  calendar: contributionWeeks(repoList),
  repos: Object.fromEntries(repoEntries),
};

writeFileSync(OUT, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`synced ${OWNER}: ${snapshot.repoCount} repos, ${snapshot.mergedPRs} merged PRs, ${snapshot.openPRs} open PRs`);
