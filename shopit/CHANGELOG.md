### Change: version 0.1.21 date 2026/12/25

Breadcrumb rework: Route.tsx rebuilt from a raw-pathname strip into a real breadcrumb, mounted once in the root layout instead of hand-pasted into every page.

- components/Route.tsx: rewritten — Persian segment labels (ROUTE_LABELS), product detail resolves the real product title via /api/product so the ObjectId never renders, "/" separator, <nav aria-label> + <ol> + aria-current="page", JSON-LD BreadcrumbList for SEO, gold-dark hover (#b07d00) replacing the stray blue, logical RTL spacing (no more mr-10 collision), one width system (w-4/5 desktop, px-4 full-bleed mobile), h-12 with no padding war, hides itself on "/" and on unknown segments (raw ids, mistyped urls, /panel)
- app/layout.tsx: <Route /> mounted once inside <main> above {children} — same doctrine as the footer; pages must not render their own
- Removed manual <Route /> mounts + imports from app/page.tsx, app/cart/page.tsx, app/wishlist/page.tsx, app/products/page.tsx, app/products/[id]/page.tsx (4 branches), app/profile/page.tsx, app/profile/components/ProfileInfo.tsx, app/tickets/page.tsx (2 branches)
- /panel keeps its Navbar but gets no breadcrumb (admin surface, nests its own <main> — a <nav> there would nest landmarks)
- breadcrumb bar restyled: gray #f8f8f8 replaced with a white→pale-yellow gradient (to #fffbe8) and a warm bottom border (#f5ecc8) so it reads as part of the gold header instead of a gray strip
- app/layout.tsx: <Navbar /> lifted into the root layout above <main> — pages rendered their own navbar inside children, which put the layout-mounted breadcrumb ABOVE the navbar; the order navbar → breadcrumb → content is now fixed in one place
- removed per-page <Navbar /> mounts + imports from app/page.tsx, not-found.tsx, cart, wishlist, products, products/[id] (4 branches), profile, ProfileInfo.tsx, tickets (2 branches), panel (3 branches — the checking branch is now an empty flex box, the navbar comes from the layout)
- components/navbar components/ProfileBtn.tsx: added missing "use client" — it uses useSelector but was only legal while every page was a client component; with the navbar in the server root layout it crashed the RSC boundary. Swept all navbar/footer components: ProfileBtn was the only one missing the directive
- app/layout.tsx: <main> background changed from bg-inherit to bg-white — the body is #0a0a0a under dark prefers-color-scheme, and with the navbar/breadcrumb in the layout the page-level bg wrappers no longer covered the chrome/content seam; the dark body bled through as a black gap on the home page

### Change: version 0.1.20 date 2026/12/21

Cart and wishlist UI retouch: the rebuilt pages now wear the tickets-page design language instead of the legacy div-soup.

- app/cart/components/Product.tsx: row layout — 72px thumbnail in a bordered frame, title hover state, unit price under the title, a real pill-style quantity stepper (− value +, bordered segments), line total, delete icon with hover tint
- app/cart/components/ProductList.tsx: rows inside one white card (#d1d1d1 border, hairline dividers) — the tickets-list idiom
- app/cart/components/Payment.tsx: summary card — item count, total, final amount in red, sticky on desktop (lg:sticky top-24), honest note that checkout is coming
- app/cart/components/Loading.tsx: skeleton rows (animate-pulse) shaped like real cart lines instead of one line of text
- app/cart/components/Empty.tsx: empty state with glyph, copy, and a working link back to the shop
- app/cart/components/BackToHomeBtn.tsx + RefreshBtn.tsx: buttons unified to the h-11 rounded-md idiom used across the tickets pages
- app/cart/page.tsx: two-column layout on desktop — rows right, sticky summary left; error state as a card with retry
- app/wishlist/page.tsx: container rhythm matched to the cart page
- app/wishlist/components/ProductsList.tsx: rows in one card, skeleton loading, empty state with glyph + link
- app/wishlist/components/product.tsx: row layout matching the cart rows — thumbnail, availability as a status pill (green/gray, tickets idiom), delete with hover tint
- app/wishlist/components/Table.tsx: simplified to the page title (the old hidden column header was misaligned decoration)
- tsc --noEmit clean

### Change: version 0.1.19 date 2026/12/21

Cart and wishlist pages rebuilt on the tickets template; chat colours and wrapping recorded from the previous round.

- app/cart/tools/handleCartRequests.ts: NEW — typed cart API layer ({ error } | typed payload, token in the body per repo convention); CartItem/CartProduct types replace the fictional Item interfaces that typed literal values; MAX_QUANTITY mirrors the server ceiling
- app/cart/page.tsx: rewritten — identity from state.user.token only; the old page posted { userId, productId } with no jwt to /api/cart (behind requireAuth), so every signed-in mutation died with 401 inside a swallowing catch; real loading/error states (a failed fetch is no longer an empty cart, the spinner no longer sticks); deleted-item races dropped instead of rendering NaN rows
- app/cart/components/Product.tsx: rewritten — working +/− quantity stepper (calls the same endpoint, parent owns the request), line total, delete, Persian price formatting
- app/cart/components/Payment.tsx: rewritten — total computed from joined cart lines with a Number.isFinite guard; the dead coupon and checkout buttons are removed (no checkout API exists — a dead button is a lie to the customer); Math.floor(...).toFixed(2) nonsense gone
- app/cart/components/ProductList.tsx: typed, takes joined { product, quantity } lines
- app/cart/components/RefreshBtn.tsx: renamed from RefreashBtn.tsx (typo), typed props
- app/products/[id]/tools/addToCart.ts + components/AddToCartBtn.tsx: the other half of the 401 bug — posts the session jwt now instead of a userId the backend ignores; local-cart branch increments an existing line instead of duplicating it
- app/wishlist/tools/handleWishlistRequests.ts: NEW — typed wishlist API layer (get/remove/products-by-ids)
- app/wishlist/page.tsx: rewritten — shell page; loading/error states moved into ProductsList (the old page states were never set)
- app/wishlist/components/ProductsList.tsx: rewritten — identity from state.user.token (the direct session-cookie read is gone), the raw API result can no longer land in the products array as an error object, working delete with per-row removing state, retry on error
- app/wishlist/components/product.tsx: the delete button's onClick is no longer commented out — /api/wishlist/remove is wired and tested
- store/wishlist.ts: type corrected to string[] (the document-array shape was fiction; removeFromWishlist filtered on item._id which never matches a string)
- app/profile/tools/handleSession.ts, handleUpdateCart.ts: removed console.logs — one printed the session token (a credential) to the browser console
- app/products/[id]/components/AddToWishlistBtn.tsx: removed debug console.logs
- Deleted: pages/api/getWishlist.ts (empty stub), app/cart/tools/handleDelete.ts (0-byte file), app/wishlist/tools/handleGetWishList.ts (superseded), app/wishlist/components/LoadingList.tsx (unused)
- Ticket chat (from the previous round, recorded here): both user and admin chatrooms use the soft pastel pair (user #fff3d1 cream, support #eef2f6 slate) with break-words so long messages wrap
- tsc --noEmit clean

### Change: version 0.1.18 date 2026/12/20

User-side support tickets: /tickets surface with list, thread view, and new-ticket form; support entry points in the navbar and profile menu.

- svg/support.svg: NEW — headset icon, plain black-fill like the existing icons
- components/navbar components/SupportBtn.tsx: NEW — links to /tickets; mounted in the shared Navbar so the landing page and every page get the entry point (the navbar also renders on /panel — /tickets is harmless there)
- app/profile/components/ProfileInfo.tsx: NEW پشتیبانی menu entry between جزئیات حساب and خروج, linking to /tickets
- app/tickets/page.tsx: NEW — three views over one fetch (list / thread / new-form); signed-out visitors get a sign-in gate linking to /profile; the jwt travels in the request body per the repo convention, never as a header
- app/tickets/tools/handleCreateTicket.ts + handleTicketRequests.ts: NEW — typed axios calls for create/list/get/message/read; Ticket/TicketMessage types mirror the backend contract; backend errors surfaced verbatim (closed-ticket 409 included)
- app/tickets/components/TicketList.tsx: NEW — subject, status pill, last-message preview, userUnread badge (adminUnread never shown user-side), fa-IR date formatting
- app/tickets/components/TicketThread.tsx: NEW — message bubbles, Enter-to-send composer, clears userUnread once on open, closed tickets show a notice instead of the composer; auto-scroll targets the message box (scrollTop), never the document (scrollIntoView dragged the whole page to the bottom on send)
- app/tickets/components/NewTicketForm.tsx: NEW — subject ≤120 / message ≤2000 with maxLength mirroring backend limits; local error state (a failed create never breaks the page)
- lib/adminTickets.ts: NEW — admin ticket API calls (list/get/message/read/status) carrying adminToken from the admin cookie; error contract mirrors adminSession.ts (401 → "unauthorized", everything else → "connection"), closed-ticket 409 surfaces the server message verbatim
- app/panel/components/TicketsPane.tsx: NEW — the تیکت‌ها tab: debounced search (subject/user id), all/open/closed filter, unread-only checkbox, list with unread dot and last-message preview, thread view with composer (Enter-to-send), open/close toggle, adminUnread cleared on open; auto-scroll scoped to the message box (scrollTop, never scrollIntoView)
- app/panel/page.tsx: the تیکت‌ها tab now renders TicketsPane instead of the EmptyPane placeholder
- tsc --noEmit clean; RTL Persian throughout, Yekan font inherited

### Commit: version 0.1.17 date 2026/12/18

Add the /panel admin surface (signin form, cookie session, server-side sign-out) with session restore that survives network errors.

### Change: version 0.1.17 date 2026/12/18

Admin sign-out now revokes server-side; session restore survives network blips.

- lib/adminSession.ts: NEW handleAdminSignout — calls POST /api/admin/signout so the token's session key is destroyed server-side, then clears the cookie whatever the server answers (a dead network must not leave a "logged in" panel)
- lib/adminSession.ts: handleAdminSession no longer clears the cookie on every error — only a server 401 means "session-expired"; network failures and 5xx now return "connection-error" and keep the cookie so a reload retries instead of forcing a fresh login
- app/panel/page.tsx: signOut awaits handleAdminSignout instead of only clearing the cookie
- tsc --noEmit clean

### Change: version 0.1.16 date 2026/12/07

Audit fixes on the /panel admin session.

- lib/adminSession.ts: the cookie expired in 12h while the token lives 18h, so the cookie evicted a token the server still accepted and forced a re-login for no server-side reason; cookie lifetime raised to 24h so the token is always the shorter party (signin and session-restore both)
- app/panel/page.tsx: comment claimed tokens are signed with ADMIN_JWT_SECRET, which no longer exists; corrected to describe the random per-login in-memory key
- tsc --noEmit clean

### Change: version 0.1.15 date 2026/12/04

Add the /panel admin surface with its own signin flow, with mock content until admin APIs exist.

- app/panel/page.tsx: rewritten from the stub — restores the admin session on mount, shows the signin form when there is no admin token, shows the mock body (stats + last orders) when authenticated; sign-out clears only the admin cookie
- components/AdminSignIn.tsx: NEW — username/password form in the storefront's design language; never dispatches setUser, so an admin session cannot land in customer Redux state
- lib/adminSession.ts: NEW — cookie `admin_session` (deliberately not HttpOnly, like the customer `session` cookie, because the client must read it to send in the request body), handleAdminSignin, handleAdminSession
- Security boundary is the server secret, not the route: every admin call carries a token signed with ADMIN_JWT_SECRET, which the customer JWT secret cannot produce. Errors are read from ui.error for consistency with the storefront forms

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