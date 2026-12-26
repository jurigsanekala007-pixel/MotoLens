# AGENTS.md (MotoLens)

## Commands
- `npm run dev` — runs `tsx server.ts` (Express API + Vite middleware, single server; default `PORT=3000`).
- `npm run build` — Vite production build to `dist/` (custom plugin copies `src/assets` to `dist/src/assets` so `/src/assets/...` URLs resolve in prod; keep it).
- `npm run start` — `node server.ts` (serves `dist/` + API; see gotcha below).
- `npm run lint` — TypeScript typecheck only (`tsc --noEmit`). ESLint config exists (`eslint.config.mjs`, Firebase rules plugin) but there is no `npm run eslint` script.
- `npm run test` — runs `tsx tests/diagnosticEngine.test.ts` (Node `assert/strict` script, no Vitest runner wired). Run a single test by executing the specific file with `tsx`.

## Architecture (real, not the blueprint)
- **Not** the Next.js/Supabase stack described in `AI Motorcycle Diagnostic Assistant.txt`; that file is aspirational reference. Actual app is a Vite + React SPA with an Express backend.
- `server.ts` — app entrypoint: `/api/health`, `/api/mechanic-chat`, `/api/diagnose`, `/api/diagnosis/questions`, `/api/knowledge/discover` (Gemini via `@google/genai`), in-memory AI rate limit, serves Vite (dev) or `dist/` (prod). Imports shared domain logic from `src/lib/*` and `src/data/*` (note `.ts` extensions in imports, ESM `"type":"module"`).
- `src/main.tsx` -> `src/App.tsx` — React SPA; `App.tsx` holds primary UI/workflow state (diagnosis, chat, cloud sync, safety). `src/components/` = UI; `src/data/` = static domain data/knowledge/visual-asset resolvers; `src/lib/` = `safetyEngine.ts`, `validation.ts`, `firebase.ts`, `cloudSync.ts`; `src/types/motolens.ts` = shared types.
- `@/*` path alias resolves to repo root (see `tsconfig.json` and `vite.config.ts`).

## Domain & safety invariants (do not break)
- AI analyzes/explains; it must not declare a single certain root cause from one complaint. Keep 4-tier likelihood (`STRONG|MEDIUM|LOW|UNDETERMINED`), no fake percentages. Specs/torque/pressure/voltage values must be framed as general references and verified against the exact service manual.
- Safety is deterministic and server-authoritative: `src/lib/safetyEngine.ts` rules run server-side; server merges AI safety via `mergeSafety` and must **never** downgrade a server-detected hazard (CRITICAL triggers hard-gate DIY repair steps in `/api/mechanic-chat`).
- External discovery (`/api/knowledge/discover`) returns candidate/provenance data only; never auto-promote to verified facts. RAG/knowledge must be filtered by vehicle family/applicability (`src/data/vehicleFamilies.ts`, `src/data/knowledgeBase.ts`).
- Visuals are conceptual/illustrative unless explicitly verified; keep honest labeling (`src/data/visualAssetResolver.ts`).
- Firestore rules (`firestore.rules`, spec in `security_spec.md`) are strict default-deny, verified-email + owner-only, fixed schemas/bounds, immutable ownership/timestamps, valid-ID path guards. Client writes in `src/lib/cloudSync.ts` must stay within those allowed fields/values.

## Gotchas
- Secrets/config: `.env.example` defines `GEMINI_API_KEY` and `APP_URL`; server uses `dotenv`. AI endpoints fail without a valid `GEMINI_API_KEY`.
- `npm run start` uses `node server.ts` (TS file) while dev uses `tsx`; confirm runtime support before relying on `start` in production.
- No README. `index.html` is Indonesian and PWA-themed (MotoLens AI). `DISABLE_HMR` env toggles Vite HMR/watch (AI Studio behavior) — don't remove that logic.
- When changing diagnosis/safety/validation/knowledge behavior, update/run `npm run test` and `npm run lint`.

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, read `antislop.md` (core) and then the skill for the task:
- UI / visual: `skills/antislop-ui/SKILL.md`
- Copy & text: `skills/antislop-copywriting/SKILL.md`
- People: `skills/antislop-human/SKILL.md`
- Mobile / responsive: `skills/antislop-layoutmobile/SKILL.md`
- Code comments: `skills/antislop-code/SKILL.md`
Before starting, ask the user when antislop applies: during the work, or after it is done.
<!-- antislop:end -->
