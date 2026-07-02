# docs/po/prototype/ — PO UX prototype

This is where the PO builds the **throwaway demo prototype**. Standard: [`../CLAUDE.md`](../CLAUDE.md) → *Prototype rules*.

- **Stack:** Next.js (App Router) + TypeScript + Tailwind CSS — the same stack, token *values*, and component library as `frontend/` (component library per [ADR-0003](../../tech-lead/adr/0003-frontend-component-library.md)), so the demo looks like production and components transfer on handoff.
- **Purpose:** UX validation only — **demo-grade**: mock data, no real API/auth/i18n/tests. It is **thrown away** once the screens ship; `frontend/` is the real production app and owns the authoritative tokens/components.
- **Not yet scaffolded.** The earlier CDN (React+Tailwind via `<script>`) scaffold was removed when the standard moved to Next.js (`DEC-010` amendment / `DEC-012`). Scaffold a Next.js app here when ready; `node_modules/` and `.next/` stay gitignored.

> Reminder (from the standard): login must show a **demo login per role**; routes mirror the PRD modules; every screen shows loading/empty/error/success; the prototype shows layout & flow, **not** validation rules or money rounding (those live in the PRD §10).
