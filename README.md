# FORM frontend

React and TypeScript frontend for the FORM parts explorer. Install Node.js 24, run `npm ci`, then use `npm run dev` for local development. Run `npm run format:check`, `npm run lint`, `npm run model:check`, `npm test`, and `npm run build` before review.

This repository uses public GitHub hosting. Keep restricted CAD and industrial assets out of Git. See `AGENTS.md` for contributor and Git identity rules.

The Vercel project builds from `main`. The routing configuration serves the
React pages on direct visits and forwards catalog reads to the existing Render
service. The demonstration catalog is publicly readable and uses sourced WEG product data.
The 3D library loads independently of the API. Choose Motors, Individual parts,
or Products to inspect an educational assembly. The item URL can be shared,
for example `/?item=w60-wpii-educational` or `/?item=open-ball-bearing`.

To test the existing password gate for a restricted deployment, set
`VITE_FORM_CATALOG_REQUIRE_PASSWORD=1` in the hosted build and select
`FORM_ACCESS_MODE=hosted-catalog` in Render. A future official WEG project
can adopt the access controls required for its internal data and users.
