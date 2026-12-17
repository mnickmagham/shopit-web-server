---
name: shopit-dev
description: Project conventions and guardrails for the Shopit e-commerce app
  (Next.js frontend + Express backend). Use whenever working in the shopit or
  shopit-backend codebases — features, bugs, refactors, API changes, database
  queries, or auth. Also use when the user mentions shopit, the shop, cart,
  wishlist, products, or the panel.
---

# Shopit Dev

Conventions for the Shopit monorepo: `shopit/` (Next.js App Router, Redux,
Tailwind, RTL Persian UI) and `shopit-backend/` (Express + TypeScript + Mongoose).

## How to work here

1. **Backend changes go through the ORM layer** (Mongoose models/controllers) —
   never hand-built query strings. Auth middleware (`requireAuth`, `requireAdmin`)
   guards every non-public route; new routes must declare theirs explicitly.
2. **Frontend is client-heavy by legacy** — new pages should prefer server
   components or API routes unless client state is genuinely required. Redux
   (`store/user`) holds cart/wishlist/session state; sync it to the DB on
   login/logout, never trust the client copy alone.
3. **RTL first**: UI text is Persian, `dir="rtl"`, Yekan font. Don't introduce
   LTR-only layouts or hardcoded English strings in user-facing components.
4. **Changelog discipline**: both `shopit/CHANGELOG.md` and
   `shopit-backend/CHANGELOG.md` get an entry before any commit, in the format
   at the top of each file.
5. **Tests**: backend controllers have Jest tests under
   `src/controllers/__tests__/` — add coverage for new endpoints. Mock external
   APIs; never hit a live service in tests.

## Gotchas discovered the hard way

- Session auth uses a plain `session` cookie on the frontend and a `jwt` field
  in the request body for backend calls — both conventions predate you; follow
  them, don't "fix" them mid-feature.
- Wishlist sync (local → DB on login, clear on logout) is load-bearing; changes
  to auth flow must preserve it.