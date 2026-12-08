# FORM frontend

React and TypeScript frontend for the FORM parts explorer. Install Node.js 24, run `npm ci`, then use `npm run dev` for local development. Run `npm run format:check`, `npm run lint`, `npm run model:check`, `npm test`, and `npm run build` before review.

This repository uses public GitHub hosting. Keep restricted CAD and industrial assets out of Git. See `AGENTS.md` for contributor and Git identity rules.

The Vercel project builds from `main`. The routing configuration serves the
React pages on direct visits and forwards catalog reads to the existing Render
service. The public W22 viewer loads independently. On hosted catalog pages,
readers enter the password configured in Render. The browser keeps the
authenticated session in memory for the current page load.

For a Render Static Site with only the educational viewer, use
`npm ci && VITE_FORM_VIEWER_ONLY=1 npm run build` and publish `dist`.
This build loads the W22 and its reference content without the catalog API.
