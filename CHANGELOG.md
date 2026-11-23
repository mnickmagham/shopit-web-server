### Change: version 0.1.9 date 2026-11-23

Sync local wishlist to DB on login/signup; clear wishlist on logout.

- shopit/app/profile/tools/mergeWishlistToDb.ts (NEW): posts each local productId to POST /api/wishlist/add {jwt, productId}; skips failures; token guard.
- shopit/app/profile/components/SignInForm.tsx: after setUser, dispatch setIsLoggedIn(true) and await mergeWishlistToDb(res.token, localWishlist).
- shopit/app/profile/components/SignUpForm.tsx: after setUser, dispatch setIsLoggedIn(true) and await mergeWishlistToDb(res.token, localWishlist).
- shopit/app/profile/page.tsx: handleSessionCheck after setUser, dispatch setIsLoggedIn(true) and await mergeWishlistToDb(res.token, localWishlist).
- shopit/app/profile/components/ProfileInfo.tsx: logout dispatches clearWishlist (already present).
- shopit-backend/src/controllers/wishlistController.ts: getWishlist Product.find({ _id: ... }) → Product.find({ id: ... }) because Product model uses `id` field.
### Change: version 0.1.7 date 2026-11-20
### Commit: version 0.1.8 date 2026-11-23

Fix signup not showing logged-in UI: session cookie set from plain res.token string instead of JSON-wrapped object, success message shown, and user auto-logged in after signup.

Category-related product pictures: replace random picsum.photos seeds with per-category themed seeds so each product renders an image related to its category.

- shopit-backend/src/seed.ts: every product's pictureUrls now use category-themed seeds (car, beauty, book, tech, fashion, garden, home, sport, toy) with three fallback URLs each


### Change: version 0.1.6 date 2026-11-20

Complete seed data: add price field, sample comments, and fallback picture URLs to all 120 products; make product image render fall back through multiple URLs.

- shopit-backend/src/models/Product.ts: added required `price` field to schema and interface
- shopit-backend/src/seed.ts: every product now has price (realistic by category), non-empty sample comments, and three picsum.photos picture URLs for fallback
- shopit/app/products/[id]/components/ProductImage.tsx: falls back through picture URLs on load error instead of showing blank

### Commit: version 0.1.6 date 2026-11-20

Complete seed data with price, comments, and image fallbacks; fix product image reliability.

### Change: version 0.1.5 date 2026-11-20

Fix category filter not affecting search results.

- shopit-backend/src/controllers/productsController.ts: category filter now uses case-insensitive exact match so frontend Title-Case values (e.g. "Electronics") match lower-case stored DB values (e.g. "electronics")

### Commit: version 0.1.5 date 2026-11-20

Fix category filter not affecting search results via case-insensitive exact category match.

### Change: version 0.1.4 date 2026-11-20

Enable hot reload for frontend and backend via Docker Compose.

- shopit/Dockerfile: switched from `next build`+`next start` to `next dev --turbopack --hostname 0.0.0.0`, NODE_ENV=development, CHOKIDAR_USEPOLLING=true
- shopit-backend/Dockerfile: switched from `tsc build`+`node dist/server.js` to `npm run dev` (nodemon + ts-node), NODE_ENV=development
- shopit-backend/nodemon.json: added legacyWatch for Windows Docker file watching
- docker-compose.yml: volume mounts for shopit/ and shopit-backend/ source dirs, CHOKIDAR_USEPOLLING env, NODE_ENV=development

### Commit: version 0.1.4 date 2026-11-20

Enable hot reload via Docker Compose: frontend runs next dev, backend runs nodemon, both with source volume mounts.

### Change: version 0.1.3 date 2026-11-20

Remove "Project Under Development" banner from all pages.

- shopit/app/layout.tsx: deleted the top banner div showing "Project Under Development . . ."

### Commit: version 0.1.3 date 2026-11-20

Remove "Project Under Development" banner from the root layout so it no longer appears on any page.

### Change: version 0.1.2 date 2026-11-20

Consolidate frontend and backend into a single root git repository.

- Removed nested .git from shopit/ and shopit-backend/
- All project files now tracked under one root repo

### Commit: version 0.1.2 date 2026-11-20

Consolidate shopit and shopit-backend into a single root git repo.

### Change: version 0.1.1 date 2026-11-09

Add DB seed script with 120 initial products across 12 categories.

- shopit-backend/src/seed.ts: expanded to 120 products filling all Product fields (id, title, available, description, pictureUrls, categories, tags, info, options, comments, scores) with picsum.photos placeholder image URLs
- shopit-backend/package.json: seed script already wired as "ts-node src/seed.ts"
- Seeded 120 products into MongoDB and verified via POST /api/products (totalProducts: 120, pagination working)

### Change: version 0.1.0 date 2026-11-08

Add single root-level docker-compose.yml to run frontend, backend, and MongoDB together.

- docker-compose.yml: mongodb (mongo:7), backend (shopit-backend/Dockerfile), frontend (shopit/Dockerfile) on one bridge network
- shopit/Dockerfile: node:20-slim, next build + next start, NEXT_PUBLIC_BASE_URL build arg
- shopit/.dockerignore: exclude node_modules, .next, .git, .env from build context
- shopit-backend/Dockerfile: node:20-slim, tsc build, node dist/server.js
- shopit-backend/.dockerignore: exclude node_modules, dist, .git, .env from build context

### Commit: version 0.1.0 date 2026-11-08

Add Docker Compose setup for ShopIt frontend, backend, and MongoDB.

### Commit: version 0.1.1 date 2026-11-09

Add DB seed script with 120 initial products across 12 categories.
