<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Ismail Workstation — agent notes

## Source of truth

- Owner: **Ismail Hafiane** (`ismail`), NOC Analyst (N1), Morocco. Canonical personal data lives in `index.html`, `style.css`, `script.js`, `assets/Ismail-Hafiane-CV.pdf`, and `_legacy/`; do not ask him to repeat bio, links, education, roles, or skills.
- Links: `github.com/ismail-hafiane` · `linkedin.com/in/ismailhafiane7` · `ismail.hafiane.it@gmail.com`. Shipped CV copy is `public/about/resume.pdf`.
- Goal: faithful recreation of https://github.com/Deepnar/deepnar-workstation — full boot/greeter/desktop, windows, explorer/buffers, terminal, agent, finder, Pry, Orbit, and Signal graph. Do not simplify into cards.
- Replace reference identity everywhere: `Deepnar`, `deepnar`, `Deepesh`, `orien`, `~/home/deepnar`, and stale demo URLs/assets. Current stragglers include `README.md`, `ARCHITECTURE.md`, `LICENSE`, `package.json`, `src/generated/github.json`, `scripts/sync-github.mjs`, browser suites, `src/lib/assistant/*`, `src/lib/terminal.ts`, `src/system/pry.ts`, `public/*` branding, and `deepnar-*` localStorage keys. Search with `rg -n -i 'deepnar|deepesh|orien'` before declaring done.
- No fabricated projects, papers, PRs, or achievements. `src/content/*` is the current sanitized model presented by the VFS; audit claims against the original static portfolio and CV before expanding it. `src/content/oss.ts` and `achievements.ts` are intentionally empty.

## Architecture

- `src/vfs/vfs.ts` (`HOME = "/home/ismail"`) is the single filesystem. Explorer, terminal, buffers, finder, assistant, deep links, and graph open actions all resolve through it; edit content in `src/content/*`, not random UI copy.
- Terminal (`src/lib/terminal.ts`, `src/workstation/XTerminal.tsx`) is a safe client-side interpreter over the VFS, not a real shell/pty. Assistant (`src/lib/assistant/*`) is deterministic/local with cited buffers; no model, key, or network.
- Desktop spaces: `1` workstation · `2` Orbit · `3` Signal. App phase/preferences live in `src/lib/store.ts`. Deep link example: `?open=~/about/README.md`.
- `src/generated/github.json` is an authoring-time snapshot, not runtime data. `npm run sync-github` needs local `gh` auth and still hardcodes `Deepnar`; regenerate for `ismail-hafiane` before trusting its numbers.

## Commands and quirks

- `npm install`; `npm run dev` (`:3000`); `npm run build`; `npm start`; `npm run lint` = `tsc --noEmit` + `scripts/scan-secrets.mjs` + `scripts/gen-cursors.mjs --check`.
- No `npm test`. `node scripts/test-v3.mjs` and `node scripts/test-touch.mjs` require a server on `http://127.0.0.1:3001` and hardcode `/opt/google/chrome/chrome`; adapt path/port on Windows. `node scripts/agent-coverage.mjs` compiles to `/tmp/agentcov`; its fixtures/cwd still use reference identities.
- Cursor hotspots are generated: edit `scripts/cursor-hotspots-upstream.json`, then run `node scripts/gen-cursors.mjs`. Do not hand-edit `public/cursors/hotspots.json` or `src/app/cursors.css`; `lint` enforces the match.
- No env vars are needed to build/run. Optional `NEXT_PUBLIC_UPSTASH_*` only enables the Orbit leaderboard; the canonical URL is hardcoded in `src/app/layout.tsx`.
- `scan-secrets.mjs` checks only `src/`, `public/`, and `scripts/`.

## Working rules

- Before large rewrites: check `git status --short --branch`, make a checkpoint (`backup/pre-workstation` already exists), compare the reference repo, explain the plan briefly, then implement and verify with `npm run lint` + `npm run build` (plus browser suites where possible).
- `CLAUDE.md` is only `@AGENTS.md`; keep shared guidance here. `PLAN.md` is stale. `README.md`, `ARCHITECTURE.md`, and `INSPIRATION.md` still describe the reference author — trust executable config/code and the original portfolio files until reconciled.
- No `.cursor/`, `opencode.json`, CI workflows, or local Next docs are present; do not assume conventional Next APIs when installed docs are absent.
