# ADR 0001 — Modular monolith and local Compose

Accepted for Module 01. Use one Spring Boot process and a MySQL schema with domain-oriented packages. Run React as static assets under Nginx for the reproducible local target. This yields a separately testable API and avoids additional infrastructure. Reassess runtime boundaries only when deployment or workload evidence calls for it.
