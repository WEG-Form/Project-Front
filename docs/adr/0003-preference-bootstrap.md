# ADR 0003 — Resolve theme before first paint

Accepted for Module 01. A small, synchronous same-origin script resolves the initial theme and language before the React entrypoint renders. Semantic CSS custom properties feed Tailwind and component styling. React uses a media-query subscription for later automatic changes. This supports a restrictive script policy and keeps scene state stable during theme changes.
