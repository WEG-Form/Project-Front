# Frontend contributor instructions

- This repository contains the React and TypeScript client, design system, localization, themes, 3D viewer, procedural assets, manifests, frontend tests, Dockerfile, and frontend CI.
- The authorized GitHub write account is `Ana-bo-Ribeiro`. Before each commit and push, run `node scripts/git-preflight.mjs` and confirm `gh api user --jq '.login'` returns that exact login.
- Configure identity locally in this repository with Ana's verified email and `user.useConfigOnly=true`. Never modify global Git settings or use `Eduardo-T-Lino` for writes.
- Preserve existing authorship. Do not amend or rewrite other contributors' commits. Force push requires specific authorization. Use Conventional Commits for real changes only.
- Keep proprietary CAD, restricted industrial data, credentials, backups, local logs, generated builds, and unauthorized assets out of Git. The WEG logo stays local-only until remote storage is authorized.
- Public publication requires a review of the proposed changes and Git history for restricted content and secrets. For an owner-authorized public origin, set `form.allowPublicOrigin=true` in this repository's local Git configuration.
- Local hooks can be bypassed. They do not replace GitHub branch protection or account permissions. Authentication or identity failures block writes.
- Keep `main` stable; use only needed `feature/*`, `fix/*`, `refactor/*`, and `experiment/*` branches. Do not alter organization permissions.
