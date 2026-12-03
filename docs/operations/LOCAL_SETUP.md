# Local setup

Install Node.js 24, Docker and Compose v2. Start Docker. From the repository root generate a local environment via `node scripts/init-local-env.mjs`, then run `docker compose up --build --wait` and `node scripts/smoke.mjs`. Open the web UI at `http://127.0.0.1:4173`.

For fast frontend iteration, use `cd frontend`, `npm ci` and `npm run dev` on port 5173. After a production build, `npm run test:e2e` starts its own preview at 5174. First install Chromium with `npx playwright install chromium`. Set `FORM_E2E_CHANNEL=chrome` to use an installed Chrome.

If a Compose host port is unavailable, edit only the corresponding port in `.env`, rerun Compose and give the smoke script matching URLs. Preserve the database passwords once a persistent volume has been initialized. Use `docker compose ps` and review local service logs if startup fails.
