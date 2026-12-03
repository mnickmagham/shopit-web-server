### Commit: version 0.1.14 date 2026-12-04

Complete profile page (avatar upload, orders/account panels, Yekan font, blackish text), fix menu spacing, default avatar import, RTL inputs and duplicate email; replace anonymous Docker volumes with named volumes so frontend hot reload serves fresh chunks.

### Change: version 0.1.13 date 2026-12-04

Profile page UI fixes: menu spacing, default avatar, RTL inputs, single email display.

- app/profile/components/ProfileInfo.tsx: removed gap-y-2 from the menu container (uncolored bands between buttons) and added overflow-hidden; email now shown only in the headline instead of three times
- app/profile/components/Avatar.tsx: default avatar imported as a module (@/svg/profile.svg) instead of the /svg/ public path that 404'd
- app/profile/components/DashboardPanels.tsx: email and password inputs changed from dir="ltr" to dir="rtl"


### Change: version 0.1.14 date 2026-12-04

Fix Docker hot reload serving stale frontend chunks.

- docker-compose.yml: frontend /app/.next and /app/node_modules changed from anonymous volumes to named volumes (frontend_next, frontend_node_modules); anonymous volumes were reused by `docker compose restart`, so recompiled chunks were never served
  - If a change still does not appear after this fix: `docker compose down` then `up -d` — `-v` also destroys the MongoDB volume, use it only to reset data

### Change: version 0.1.12 date 2026-12-04

Profile page completion: working dashboard menu, avatar upload, Yekan font, blackish text.

- app/profile/components/Avatar.tsx: NEW — profile photo upload (FileReader → data URL → localStorage), reuses /svg/profile.svg as default, hover overlay affordance
- app/profile/components/DashboardPanels.tsx: NEW — OrdersPanel (3-order mock, expandable rows, Persian numerals, status chips) and AccountInfoPanel (name/email/password form with mismatch validation and save confirmation)
- app/profile/tools/dashboardData.ts: NEW — mock orders and drafts
- app/profile/components/ProfileInfo.tsx: menu buttons now switch panels (previously static except logout); removed دانلود ها and آدرس items; text colors changed from gray-400 to blackish #222/#111; page uses font-yekan
- tailwind.config.ts + app/globals.css: @font-face for /fonts/Yekan.ttf and Yekan-first sans stack
- public/fonts/Yekan.ttf: NEW font asset

### Change: version 0.1.0 date 2026-11-08

Add Dockerfile and .dockerignore for containerizing the ShopIt Next.js frontend.

- Dockerfile: node:20-slim, npm ci, next build + next start, NEXT_PUBLIC_BASE_URL build arg, expose 3000
- .dockerignore: exclude node_modules, .next, .git, .env from build context

### Commit: version 0.1.0 date 2026-11-08

Add Docker support for ShopIt frontend.