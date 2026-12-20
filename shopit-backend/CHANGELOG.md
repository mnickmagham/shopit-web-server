### Change: version 0.1.15 date 2026/12/21

Cart and wishlist hardening after the frontend review: quantity ceiling, idempotent wishlist semantics, error handling everywhere.

- controllers/cartUpdate.ts: quantity must be an integer in 0..99 (new MAX_QUANTITY export — the frontend stepper mirrors it); non-integer and over-ceiling values answer 400; both handlers wrap DB work in try/catch → 500 (previously an unhandled rejection killed the request with no response)
- controllers/wishlistController.ts: empty wishlist is no longer a 404 — getWishlist answers 200 with [], removeFromWishlist/clearWishlist answer idempotent 200 (a 404 on a new account's first remove was both an existence leak and a frontend error-state trigger); all handlers try/catch → 500; UpdateWishlistAfterLogin collapses into a named alias of addToWishlist (the duplicated 20-line body is gone, behaviour identical)
- controllers/productsController.ts: removed the request-payload console.log from getProductsByIds
- Tests: +8 (cart ceiling/integer/in-place-update x3, wishlist empty-200 x3, db-error 500 x1); 162 passing across 15 suites, tsc --noEmit clean

### Change: version 0.1.14 date 2026/12/20

Support tickets backend: dual-auth middleware shared by customers and admins, Ticket model, six endpoints, full test coverage — 155 tests passing, tsc clean.

- middleware/dualAuth.ts: NEW requireOneOfAuth — accepts either a customer `jwt` (JWT_SECRET) or an admin `adminToken` (per-login key), normalises to req.actor {role, id, name}; fail-closed 401 when neither verifies; actorOf() accessor mirrors authUser/adminUser
- middleware/adminAuth.ts: NEW getAdminSessionKey(kid) — narrow read seam into the private per-login key store, so dual-auth verifies admin tokens with the same key material as requireAdmin without exposing the map
- models/Ticket.ts: NEW — chat thread between one user and the admin team; embedded messages with senderName snapshots (admins have no User doc to join); per-side unread flags for O(1) badge writes; open/closed status
- controllers/ticketsController.ts: NEW — createTicket/listTickets/getTicket/sendTicketMessage/markTicketRead/setTicketStatus; identity from req.actor only, never the body; foreign tickets 404 (never 403 — no existence oracle); closed tickets reject sends with 409; status changes admin-only (403 for users); subject ≤120 chars, message text ≤2000
- server.ts: mounts the six POST /api/tickets/{create,list,get,message,read,status} routes behind requireOneOfAuth
- Tests: +41 (ticketsController 29, dualAuth 8, Ticket schema 4); tickets test mocks jsonwebtoken repo-style (the real module cannot load on this Node version); 155 passing across 15 suites, tsc --noEmit clean

### Commit: version 0.1.13 date 2026/12/18

Add the admin auth namespace (per-login in-memory signing keys, separate from user auth) with sign-in/session/sign-out endpoints, boot guards, and full test coverage; 92 tests passing.

### Change: version 0.1.13 date 2026/12/18

Audit fixes: server-side admin sign-out, boot guard on ADMIN_JWT_EXPIRES_IN.

- middleware/adminAuth.ts: NEW revokeAdminToken(kid) — destroys a session key so a signed-out token stops verifying server-side; deleting the client cookie alone left the token usable by anyone who copied it
- middleware/adminAuth.ts: NEW getAdminKid(token) — reads the kid off an already-verified token without re-verifying, for the sign-out controller
- controllers/adminController.ts: NEW adminSignoutController — mounted at POST /api/admin/signout behind requireAdmin; revokes the caller's session key, reports success even for a malformed token (the client clears its cookie regardless)
- server.ts: mounts the signout route
- middleware/adminAuth.ts: assertAdminConfig now rejects an ADMIN_JWT_EXPIRES_IN spelling tokenLifetimeMs cannot parse (e.g. "30m", "7 days") — previously jwt.sign honoured it while the key store fell back to 18h, minting keys that expire before their own tokens ("7d" is valid and unaffected)
- Tests: +10 (revoke x2, boot guard x2, getAdminKid x2, signout controller x4); 92 passing across 11 suites, tsc --noEmit clean

### Change: version 0.1.12 date 2026/12/07

Audit and repair of the admin auth flow: broken test, frozen config constant, unfaithful jwt mock, stale docs.

- middleware/__tests__/adminAuth.test.ts: the "admin claim absent" test was syntax-broken (a duplicated `requireAdmin` block outside any `it`), so the whole suite failed to compile; rewritten so the token matches a STORED key and only the `admin !== true` check rejects it
- verifyMock now resolves by (token, key) pair instead of key alone — the key-only lookup let a claim-carrying sibling token mask a claim-less one, i.e. the mock was more permissive than the real library
- middleware/adminAuth.ts: TOKEN_LIFETIME was captured at module load, so an ADMIN_JWT_EXPIRES_IN override after import was invisible (dead config + untestable); read at call time now
- .env.example / .env / server.ts comments: ADMIN_JWT_SECRET was still documented as required, but no code reads it (each login mints a random in-memory key); removed from both files and all comments
- Live verification: signin 200, session restore 200, forged token (admin claim, no kid) 401, tampered signature 401, user-namespace token 401, restart invalidates every outstanding token, MAX_SESSION_KEYS=16 keeps the newest and evicts the oldest
- Tests: 82 passing across 11 suites, tsc --noEmit clean

### Change: version 0.1.11 date 2026/12/04

Add a separate admin auth namespace for the /panel surface, leaving the user auth flow untouched.

- middleware/adminAuth.ts: NEW — assertAdminConfig() (boot check: ADMIN_USERNAME/ADMIN_PASSWORD must be set and ADMIN_JWT_SECRET must differ from JWT_SECRET, otherwise admin tokens would verify as user sessions), verifyAdminCredentials() (bcrypt against a hash cached at first use, never per-request), issueAdminToken(), requireAdmin() and adminUser() verifying req.body.adminToken
- controllers/adminController.ts: NEW — POST /api/admin/signin and POST /api/admin/session with an `adminSignin:<ip>` rate-limit key separate from the user `signin:<ip>` bucket
- server.ts: mounts the two admin routes behind requireAdmin only (never behind requireAuth)
- .env.example: NEW — backend previously had no example file; documents ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_JWT_SECRET, ADMIN_JWT_EXPIRES_IN
- Tests: middleware/__tests__/adminAuth.test.ts + controllers/__tests__/adminController.test.ts NEW — wrong password, unknown username (same message, same work), cached hash, user-signed token rejected with 401, ADMIN_JWT_SECRET === JWT_SECRET guard; 79 tests passing across 11 suites, tsc --noEmit clean

### Change: version 0.1.10 date 2026-11-26

Backend review fixes and complete products API test coverage.

- controllers/wishlistController.ts: getWishlist queries Product by _id to match the frontend contract (product links use product._id)
- controllers/__tests__/wishlistController.test.ts: align Product mock field to query._id.$in
- controllers/__tests__/productsController.test.ts: NEW — getProducts, getProductById, getProductsByIds coverage (defaults, pagination, category, search, 405, 500)
- Tests: 57 passing across 9 suites; tsc --noEmit clean

### Commit: version 0.1.10 date 2026-11-26

Fix wishlist get query and add products API tests; 57 tests passing.
### Change: version 0.1.8 date 2026-11-22

Auth hardening and test coverage for the ShopIt backend.

- auth.ts: added authUser() that responds 401 and returns null instead of `req.auth!` non-null assertion; all controllers fail closed when auth is missing
- signinController.ts/signupController.ts: email validation and per-IP rate limiting on password attempts
- utils/rateLimit.ts: new fixed-window rate limiter
- Tests: auth middleware (signSessionToken/requireAuth/authUser), rateLimit, signinController, signupController, cartUpdate, wishlistController — 35 tests passing


### Change: version 0.1.0 date 2026-11-08

Add Dockerfile and .dockerignore for containerizing the ShopIt Node/Express backend.

- Dockerfile: node:20-slim, npm ci, tsc build, node dist/server.js, expose 5000
- .dockerignore: exclude node_modules, dist, .git, .env from build context

### Commit: version 0.1.0 date 2026-11-08

Add Docker support for ShopIt backend.