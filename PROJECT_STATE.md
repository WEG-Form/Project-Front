# Frontend state

- **Current scope** — React, TypeScript, localization, design system, themes, 3D viewer, procedural educational assets, frontend tests, Docker, and frontend CI. Shared project references and validation reports are in `docs/`.
- **Git** — Empty private `main`; no prior history or remote refs. Ana's login, verified email, and push permission were confirmed. Repo-scoped HTTPS credentials and identity hooks are configured; `node scripts/git-preflight.mjs` passes. Branch protection/rulesets are unavailable for private repos on the current plan.
- **Validation** — Gitleaks passed across 163 eligible files, npm audit found zero issues, Prettier/lint/model checks/build passed, and 14 Vitest cases passed in single-thread mode. Trivy found zero high/critical issues in the frontend image. WEG logo is ignored/local-only; CAD assets are not in Git.
- **Pending** — Hosted CI and visual owner approval. The companion MySQL image retains the high/critical distribution blocker.
