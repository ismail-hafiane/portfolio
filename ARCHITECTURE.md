# ARCHITECTURE — Ismail Workstation (public)

A portfolio structured as a small simulated computer. A visitor enters a
guest session, opens one workstation application, and discovers Ismail
Hafiane's work by using the machine: files, terminal, finder, local agent,
and a deterministic history graph.

## Layers

```
boot → greeter → desktop → workstation app
                               └─ virtual filesystem (HOME = /home/ismail)
                                    ├─ buffers (files open here)
                                    ├─ terminal (interprets commands on the VFS)
                                    ├─ finder / telescope (searches the VFS)
                                    ├─ assistant (retrieves from the VFS)
                                    └─ portfolio content (lives inside)
```

- `src/system/` — Boot, Greeter, Desktop, Waybar, AppWindow, Overview,
  Pet, Overlays (toasts, contact, settings, help). OS chrome only.
- `src/workstation/` — Workstation shell, buffer line, explorer,
  Terminal, Palette (finder), Assistant, panes (home/research/oss/profile),
  highlight (tiny static syntax highlighters).
- `src/vfs/vfs.ts` — the single filesystem rooted at `/home/ismail`.
  Every node has a path, kind (dir/markdown/json/log/code/table/pdf/image/
  contact/calendar) and body. Explorer, terminal, finder, buffers,
  breadcrumbs and assistant context all resolve through
  `findNode`/`resolvePath`/`searchVfs`.
- `src/content/` — verified data (profile, about, projects, research, OSS,
  achievements). Bodies in the VFS are assembled from these modules, never
  invented. `oss.ts` and `achievements.ts` are intentionally empty: there is
  no published upstream PR record and no claimed achievement in the source
  portfolio.
- `src/generated/github.json` — authoring-time snapshot of public
  `ismail-hafiane` repositories and activity. Regenerated locally with
  `npm run sync-github` (public GitHub API via local `gh` auth); the
  deployed site never needs a token and makes no merged-PR claims.
- `src/lib/assistant/engine.ts` — deterministic local intent engine:
  normalize → entities → score intents (+workspace context) → retrieve
  from content → templated answer. No model, no key, no network.
- `src/audio/engine.ts` — procedural Web Audio UI sounds + optional
  generative room tone. OFF by default, every cue has a visual twin.

## Desktop spaces (3)

1 workstation · 2 Orbit · 3 Signal.

Inside the workstation, the VFS exposes `~/about`, `~/projects`,
`~/research`, and `~/oss`. Notes, contact, resume and the assistant are
files/tools, not desktop spaces.

## Modes

BROWSE · TERMINAL · COMMAND · SEARCH · AGENT — derived from real focus
state, not fake vim modality. Optional vim keys in settings.

## Deliberate non-dependencies

- No pty: the terminal is an xterm renderer over a safe client-side
  interpreter against the VFS, so no server shell is simulated.
- No cmdk: the finder is custom-styled Telescope semantics (fuzzy files,
  projects, commands) that cmdk theming would fight.
- No Shiki: static line-based highlighters for json/toml/log cover the
  file types shipped; Shiki's bundle is unjustified here.
- No resizable panel lib: splits are collapsible fixed regions; manual
  dividers would add fragility for little gain.
- No 3D for the companion: a small canvas sprite keeps it self-contained and cheap.

## Content policy

Only verified, public-appropriate material: shipped projects (`goinfra`,
`sysadmin-infra-project`, `ismail-workstation`), learning notes at
`~/research/learning`, homelab notes at `~/research/homelab`, the CV, and a
curated timeline. No papers, arXiv IDs, merged upstream PRs, certificates,
EGD sheets, badges, or hackathon claims. No trackers, no planning notes, no
private documents, no credentials. `npm run lint` typechecks and runs the
secret scanner.

## Updating

- Projects/research/OSS: edit `src/content/*`, rebuild. Keep OSS and
  achievements empty until there is a real public record.
- GitHub snapshot: `npm run sync-github` (needs `gh` auth locally and reads
  the public `ismail-hafiane` API).
- Public CV: replace `public/about/resume.pdf` from the shipped source CV.
- Deep links: `?open=~/projects/goinfra/README.md`, or browse
  `~/projects/goinfra` in the file tree.

## Deploy

Static-friendly Next.js, no server required, no env vars. Push to GitHub,
import into Vercel, deploy. The canonical social metadata points at
`https://portfolio-ismail-8d99.vercel.app`. All assistant behavior is
client-side and deterministic.
