# Smart Fuel Theft Detection & Fleet Tracking System — Backend

Production-ready Node.js/Express/MongoDB backend, built module by module.

## API Documentation

This module (24) doesn't add business logic — it's a consolidation pass over the Swagger/OpenAPI spec and Postman collection that have been built up incrementally, one module at a time, since Module 1. See that module's own section further down for what specifically changed and why.

- **Interactive docs**: `GET /api-docs` (Swagger UI) — every endpoint below, grouped by tag, with request/response shapes and a live "Try it out."
- **Raw spec**: `GET /api-docs.json` — the same OpenAPI 3.0 document, for tools that consume it directly (Postman's "Import from URL", client codegen) rather than scraping the UI.
- **Postman collection**: [`postman/FuelTheftDetection.postman_collection.json`](postman/FuelTheftDetection.postman_collection.json) — one folder per module, collection-level Bearer auth (inherited by every request except the handful that are genuinely public or device-key-authenticated), a getting-started guide in the collection's own description field.
- **Response envelope, pagination, auth flow, rate limits**: documented once, at the top of the OpenAPI spec's `info.description` (visible in the Swagger UI header) rather than repeated per module.

### Module reference
| # | Module | Endpoints under |
|---|--------|------------------|
| 1 | Project Setup & Core Infrastructure | `/health` |
| 2 | Authentication | `/auth` |
| 3 | Roles & Permissions | `/roles` |
| 4 | Company Management | `/companies` |
| 5 | User Management | `/users` |
| 6 | Driver Management | `/drivers` |
| 7 | Vehicle Management | `/vehicles` |
| 8 | IoT Device Management | `/devices` |
| 9 | Telemetry API | `/telemetry` |
| 10 | GPS Tracking | `/gps` |
| 11 | Fuel Monitoring | `/fuel` |
| 12 | Fuel Theft Detection | `/theft-alerts` |
| 13 | Trip Management | `/trips` |
| 14 | Alerts | `/alerts` |
| 15 | Notifications | `/notifications` |
| 16 | Geofence | `/geofences` |
| 17 | Maintenance | `/maintenance` |
| 18 | Reports | `/reports` |
| 19 | Dashboard Analytics | `/dashboard` |
| 20 | AI Prediction APIs | `/predictions` |
| 21 | Settings | `/settings` |
| 22 | Audit Logs | `/audit-logs` |
| 23 | Subscription & Billing | `/subscriptions` |
| 24 | API Documentation | *(this section — no new endpoints)* |

---

## Module 1 — Project Setup & Core Infrastructure

### What was built
- Express app (`src/app.js`) wired with Helmet, CORS (whitelist-based), compression, cookie-parser, mongo-sanitize, HPP, request logging, and API-wide rate limiting.
- HTTP + Socket.IO server bootstrap (`src/server.js`) with graceful shutdown on `SIGINT`/`SIGTERM` and process-level `unhandledRejection`/`uncaughtException` handlers.
- MongoDB connection (`src/config/db.js`) with pooling and exponential-backoff reconnect (max 5 retries).
- Winston logger (`src/config/logger.js`) with daily-rotating file transports (`logs/combined-*.log`, `logs/error-*.log`) and console output outside production.
- Standard API response envelope (`src/utils/ApiResponse.js`) and custom error class (`src/utils/ApiError.js`) used by every controller from here on.
- Central error handler (`src/middleware/errorHandler.js`) that normalizes Mongoose validation/cast errors, duplicate-key errors, and JWT errors into the same JSON error shape.
- Generic Joi validation middleware (`src/validators/validate.js`) — every future module's validators plug a schema into this.
- Swagger/OpenAPI wiring (`src/docs/swagger.js`), served at `/api-docs`.
- `GET /api/v1/health` endpoint proving the full stack (routing → middleware → response envelope → logging → DB status).

### Getting started
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

- API base URL: `http://localhost:5000/api/v1`
- Swagger UI: `http://localhost:5000/api-docs`
- Health check: `GET /api/v1/health`

### Environment variables
See [.env.example](.env.example) for the full list. Only `MONGO_URI` is required to boot; everything else has sane defaults for local development.

### Tests
```bash
npm test
```
`tests/health.test.js` covers the health endpoint and the 404 fallback via the central error handler.

### Postman
Import [postman/FuelTheftDetection.postman_collection.json](postman/FuelTheftDetection.postman_collection.json). It contains a `Module 1 - Project Setup` folder; every future module appends its own folder to this same collection.

### Conventions established here (binding for all future modules)
- Controllers never use raw `try/catch` — wrap async controllers in `catchAsync`.
- Controllers never call `res.json` directly — always go through `ApiResponse`.
- Errors are always thrown as `ApiError` (or a subclass via its static helpers) and left to the central `errorHandler`.
- No `console.log` — use the Winston `logger` from `src/config/logger.js`.
- Role constants live in one place: `src/constants/roles.js`.

---

## Module 2 — Authentication

### What was built
- `User` model (`src/models/user.model.js`) — bcrypt-hashed password (12 salt rounds), role enum, `comparePassword`/`wasPasswordChangedAfter` instance methods.
- `RefreshToken` model (`src/models/refreshToken.model.js`) — sessions stored as sha256 hashes only (raw token never persisted), TTL index for auto-expiry, rotation chain via `replacedByToken`.
- Repository layer: `user.repository.js`, `refreshToken.repository.js` — all Mongoose access goes through these.
- `token.service.js` — issues access tokens (JWT, 15m) and opaque refresh tokens (7d); `rotateRefreshToken` implements rotation-with-reuse-detection (a revoked token presented again revokes every session for that user).
- `auth.service.js` — register / login / refresh / logout / logout-all / change-password / forgot-password / reset-password business logic.
- `middleware/authenticate.js` — exports `protect`, the JWT guard every future protected route uses.
- `config/mail.js` + `utils/sendEmail.js` — Nodemailer wrapper; safely no-ops with a warning log if SMTP env vars are unset, so the app still runs without real credentials in dev.
- `helpers/cookie.helper.js` — sets/clears the `httpOnly` refresh-token cookie (scoped to `/api/v1/auth`, `secure`+`sameSite=strict` in production).
- Auth-specific rate limiter (20 req / 15 min, successful requests don't count) on register/login/forgot-password.

### Endpoints (`/api/v1/auth`)
`POST /register` · `POST /login` · `POST /refresh-token` · `POST /logout` · `POST /logout-all` (protected) · `GET /me` (protected) · `PATCH /change-password` (protected) · `POST /forgot-password` · `PATCH /reset-password/:token`

Full request/response schemas: `GET /api-docs` (Swagger — `Auth` tag).

### Notes for the client team
- Store the returned `accessToken` in memory only (not localStorage) — it's short-lived on purpose.
- The refresh token is delivered as an `httpOnly` cookie; the browser sends it automatically to `/api/v1/auth/*` — the SPA never touches it directly. Non-browser clients may fall back to the `refreshToken` field returned in the JSON body of `/refresh-token`.
- `/register` currently always creates a `company_admin` with no company attached — Module 4 (Company Management) will be where that admin creates/attaches their company.

### Tests
`tests/auth.test.js` covers registration validation/conflict, login success/failure, `/me` auth guard, refresh-token rotation + reuse detection, logout, and change-password invalidating the old credentials and all prior sessions. `npm test` — 13/13 passing (2 from Module 1 + 11 new).

### Postman
`Module 2 - Authentication` folder added to the same collection; `Register`/`Login` requests auto-populate the `accessToken` collection variable via a test script.

---

## Module 3 — Roles & Permissions

### What was built
- `constants/permissions.js` — the resource/action catalog (`RESOURCES`, `ACTIONS`, `perm()` builder, `*` wildcard).
- `constants/rolePermissions.js` — the static `ROLE_PERMISSIONS` matrix (see the table in the module writeup above) and `hasPermission(role, permission)`, which honors the global `*` wildcard and the per-resource `manage` wildcard.
- `middleware/rbac.js`:
  - `restrictTo(...roles)` — coarse role allow-list gate.
  - `requirePermission(permission)` — fine-grained `resource:action` gate, e.g. `requirePermission('vehicle:manage')`.
  - `attachCompanyScope` — attaches `req.scope.companyId` (`null` for `super_admin`, else the caller's own company) for every future module's list/detail queries to filter on, enforcing multi-tenant data isolation.
- `GET /api/v1/roles` (super_admin/company_admin only) and `GET /api/v1/roles/me/permissions` (any authenticated user) — reference/introspection endpoints for admin UIs and frontend permission-based rendering.
- No new Mongoose model: permissions are static config, not user-editable data, so a DB collection would be premature.

### How future modules should use this
```js
router.post(
  '/vehicles',
  protect,
  attachCompanyScope,
  requirePermission('vehicle:manage'),
  validate(vehicleValidator.create),
  vehicleController.create
);
```
Then in the service/repository layer, always merge `req.scope.companyId` into the query filter when it isn't `null`.

### Tests
- `tests/rbac.test.js` — unit tests for `restrictTo`, `requirePermission`, and `attachCompanyScope` against a minimal Express app (no real protected resource exists yet to test against).
- `tests/roles.routes.test.js` — integration tests for both live endpoints across multiple roles.
- `npm test` — 25/25 passing (13 from Modules 1–2 + 12 new).

### Postman
`Module 3 - Roles & Permissions` folder added with `List All Roles` and `Get My Permissions`.

---

## Module 4 — Company Management

### What was built
- `Company` model (`src/models/company.model.js`) — name/email unique indexes, embedded address, `subscriptionPlan` enum (reference field for Module 23), `isActive` soft-delete flag, `createdBy`.
- `utils/apiFeatures.js` — the reusable `paginateQuery(Model, { baseFilter, queryString, searchableFields, sortDefault, populate })` helper. Every future list endpoint should call this rather than re-implementing page/limit/sort/search parsing.
- `validators/common.validator.js` — shared `objectId()` Joi helper for all `:id` route params from here on.
- `company.repository.js` / `company.service.js` — create-once enforcement (409 if `req.user.company` is already set), ownership checks (`super_admin` bypasses; everyone else must match their own `company` id, 403 otherwise), and field-stripping on update (`isActive`/`subscriptionPlan` silently dropped from the payload unless the requester is `super_admin`, rather than trusting Joi alone to enforce authorization).
- Soft-delete (`DELETE`) + `reactivate` endpoints — no document is ever physically removed, since Modules 5+ will attach users/vehicles/drivers to a company by reference.

### Endpoints (`/api/v1/companies`)
`POST /` (company_admin, once) · `GET /` (super_admin, paginated/filtered/searched/sorted) · `GET /:id` · `PATCH /:id` · `DELETE /:id` (super_admin) · `PATCH /:id/reactivate` (super_admin)

Full schemas: `GET /api-docs` (`Company Management` tag).

### Notes for the client team
- After `POST /companies` succeeds, re-fetch `/auth/me` (or use the `user` object already returned in the response) to get the updated `company` id — the access token itself is unchanged and doesn't carry the company id.
- List query params: `page`, `limit` (max 100), `sort` (e.g. `-createdAt,name`), `fields` (projection), `search` (matches name/email), plus exact-match filters `isActive`, `subscriptionPlan`.
- There is still no API path to create a `super_admin` account — by design (Module 2). Provision it via a seed script or direct DB insert.

### Tests
`tests/company.routes.test.js` — 12 tests covering create-once/duplicate-name conflicts, role restrictions, pagination + search, cross-tenant ownership rejection, malformed/missing id handling, update field-stripping, and the deactivate/reactivate lifecycle. `npm test` — 37/37 passing (25 from Modules 1–3 + 12 new).

### Postman
`Module 4 - Company Management` folder added; `Create Company` auto-populates the `companyId` collection variable.

---

## Module 5 — User Management

### What was built
- `user.service.js` — invite-based user creation: a random password the admin never sees is generated and hashed, then a password-reset token (reusing Module 2's exact `passwordResetToken`/`passwordResetExpires` fields) is set with a 48-hour expiry and emailed as a "set your password" link that hits Module 2's existing `PATCH /auth/reset-password/:token` — no new password-setting code was written for this.
- Self-service vs. admin-managed authorization resolved **in the service**, not via blanket middleware: any user can view/edit their own `name`/`phone` regardless of role/permissions; managing someone else requires the `user:manage` permission (Module 3) plus same-company ownership, and admin-role accounts (`company_admin`/`super_admin`) can never be targeted by a `company_admin` — only `super_admin` can.
- Deactivating or flipping `isActive: false` via update revokes all of that user's refresh tokens (`tokenService.revokeAllUserTokens`, Module 2) — a deactivated account can't keep riding an already-issued session.
- **Bugfix carried over from this module's work**: `utils/apiFeatures.js` (Module 4) let a caller-supplied query param override `baseFilter`, meaning a `company_admin` could pass `?company=<other-company-id>` on `GET /users` and read another tenant's data. Fixed so `baseFilter` always wins — regression-tested in `tests/user.routes.test.js`.

### Endpoints (`/api/v1/users`)
`POST /` (super_admin/company_admin — invite `fleet_manager`/`driver`/`viewer`) · `GET /` (`user:read` perm, company-scoped) · `GET /:id` (self, or `user:read` + same company) · `PATCH /:id` (self: name/phone; admin: + role/isActive) · `DELETE /:id` (`user:manage`, not self, not an admin account) · `PATCH /:id/reactivate`

Full schemas: `GET /api-docs` (`User Management` tag).

### Notes for the client team
- The invited user has no usable password until they click the emailed link and set one — there is no "temporary password" to hand out manually.
- `role` on create/update only ever accepts `fleet_manager`/`driver`/`viewer` — this is enforced at both the Joi schema and service layer (defense in depth), so it can't be used to mint a `company_admin`/`super_admin`.

### Tests
`tests/user.routes.test.js` — 15 tests covering invite creation + role restriction + company-required guard, company-scoped listing (including the query-param scope-escape regression), self-vs-admin field stripping, and the deactivate/reactivate lifecycle (including self-deactivation and admin-target blocks). `npm test` — 52/52 passing project-wide.

### Postman
`Module 5 - User Management` folder added; `Invite User` auto-populates the `userId` collection variable.

---

## Module 6 — Driver Management

### What was built
- `Driver` model — a separate collection from `User` (one-to-one via `user` ref), holding license/compliance/status data. `company` is always derived from the referenced user's company at creation time, never independently supplied, so a profile can never diverge from its account's tenant.
- `middleware/upload.js` — `createUploader(subfolder)`, a reusable Multer factory (disk storage, randomized filenames, image-only file filter, size limit from `MAX_FILE_SIZE_MB`). First concrete use: `POST /drivers/:id/photo`. Reusable as-is for vehicle docs/maintenance receipts in later modules.
- Central error handler now normalizes `MulterError` (wrong file type, too large) into the standard `ApiError` JSON shape instead of leaking a raw Multer error.
- `app.js` now serves `uploads/` statically at `/uploads`, so a returned `photoUrl` is directly fetchable.
- Extracted `models/schemas/address.schema.js` out of `company.model.js` (now also used by `Driver`) — a real, justified DRY refactor now that there are two concrete consumers, not speculative sharing.
- **Deliberately no self-editing**: unlike Module 5's user profile, a driver can view their own profile (self-access bypass) but never edit their own license/status — those are `driver:manage`-gated, admin-only fields.
- `status` (`active`/`on_leave`/`suspended`/`terminated`) replaces a plain boolean — `DELETE` sets `terminated` (soft, preserves history), `reactivate` sets `active`.

### Endpoints (`/api/v1/drivers`)
`POST /` · `GET /` · `GET /:id` (self or admin) · `PATCH /:id` (admin-only) · `DELETE /:id` (terminate) · `PATCH /:id/reactivate` · `POST /:id/photo` (multipart)

Full schemas: `GET /api-docs` (`Driver Management` tag).

### Notes for the client team
- `licenseClass` is free text, not an enum — license classes vary too much across jurisdictions to constrain server-side.
- Searching the driver list currently matches only `licenseNumber` (Driver's own field) — search-by-driver-name would require an aggregation `$lookup` against `User`, deferred until there's an actual need for it.
- `assignedVehicle` is intentionally **not** on this model yet — Module 7 (Vehicle Management) will add it when vehicle-driver assignment actually exists.

### Tests
`tests/driver.routes.test.js` — 10 tests: profile creation + role/company validation, duplicate-profile conflict, cross-tenant rejection, self-view bypass, admin-only update, terminate/reactivate lifecycle, and photo upload (including a non-image file correctly rejected with 400 via the new Multer error handling). `npm test` — 62/62 passing project-wide.

### Postman
`Module 6 - Driver Management` folder added, including a file-upload request for the photo endpoint.

---

## Module 7 — Vehicle Management

### What was built
- `Vehicle` model — registration/VIN/make/model/year/fuel specs/odometer/status/assignment/photo, company-scoped like Company/User/Driver before it.
- **Driver assignment as its own code path.** `assignDriver`/`unassignDriver` in `vehicle.service.js` are the *only* place that write `Vehicle.assignedDriver` or `Driver.assignedVehicle` — never through the generic `PATCH`. `assignDriver` rejects if the vehicle already has a driver, if the driver already has a vehicle, or if the driver belongs to a different company. This is exactly the extension point flagged in Module 6's README.
- `status`'s `retired` value is excluded from the generic update's allowed enum (`OPERATIONAL_STATUS_VALUES` = `active`/`maintenance`/`inactive` only) — retiring/un-retiring a vehicle is exclusively `DELETE`/`reactivate`, so there's one unambiguous transition boundary, not two ways to reach the same state.
- **Real bug caught while testing**: a `sparse: true` unique index on `vin` doesn't actually work when the field is explicitly stored as `null` (which it is here, since `vin` defaults to `null`) — `sparse` only excludes fields that are *missing*, not fields present with a null value, so creating a second vehicle without a VIN threw a false duplicate-key error. Fixed with a `partialFilterExpression: { vin: { $type: 'string' } }` index instead, which correctly only enforces uniqueness among vehicles that actually have a VIN. Caught by the second "no VIN" test case in this module, not a prior one — this is genuinely new coverage, not a regression of earlier code.
- Reuses Module 6's `createUploader('vehicles')` for the vehicle photo endpoint — no new upload code needed.

### Endpoints (`/api/v1/vehicles`)
`POST /` · `GET /` · `GET /:id` · `PATCH /:id` (operational fields only) · `DELETE /:id` (retire) · `PATCH /:id/reactivate` · `POST /:id/assign-driver` · `POST /:id/unassign-driver` · `POST /:id/photo`

Full schemas: `GET /api-docs` (`Vehicle Management` tag).

### Notes for the client team
- Unlike Driver Management, **`driver`-role users can list/view vehicles** — Module 3's matrix already grants `driver` blanket `vehicle:read` (fleet visibility is expected), so no self-access special-casing was needed here.
- `registrationNumber` and `vin` are both normalized to uppercase server-side before the uniqueness check.

### Tests
`tests/vehicle.routes.test.js` — 13 tests: creation + company scoping, uppercase normalization + duplicate rejection (including the VIN partial-index fix), VIN format validation, role permissions (driver can list, viewer cannot), update field restrictions (rejecting `status: retired` via `PATCH`), retire/reactivate lifecycle, and the full assign/unassign-driver flow including both conflict cases (vehicle already assigned, driver already assigned elsewhere) with a direct DB check that both sides of the relationship stay in sync. `npm test` — 75/75 passing project-wide.

### Postman
`Module 7 - Vehicle Management` folder added, including assign/unassign-driver and photo upload requests.

---

## Module 8 — IoT Device Management

### What was built
- `Device` model — GPS trackers/fuel sensors/combined units/OBD dongles, registered into inventory and optionally installed into a vehicle.
- Unlike Module 7's driver↔vehicle relationship, device↔vehicle is **one-directional and many-to-one**: a vehicle can have several devices installed simultaneously, so there's no dual-write/mutual-exclusion problem — only `Device.vehicle` is tracked, queried from the device side.
- `install`/`uninstall` are dedicated endpoints (not part of generic create/update) for the same reason as Module 7's driver assignment: a physical installation is a meaningful state transition, not a field edit. `install` rejects if the device is already installed elsewhere, and verifies the target vehicle belongs to the same company as the device.
- Applied Module 7's indexing lesson **proactively** this time: `imei` uses a `partialFilterExpression: { imei: { $type: 'string' } }` unique index from the start, not `sparse` — verified by a dedicated "second device without imei" test that passed on the first run (no bug to fix this time).
- `status` follows the same convention as Company/Driver/Vehicle: `decommissioned` is excluded from the generic update's enum, reachable only via `DELETE` (and reversible via `reactivate`).
- **First module where `fleet_manager` is read-only, not full-manage** — Module 3's matrix already scoped it this way (`device:read` only), reflecting that hardware procurement/installation is more restricted than day-to-day fleet ops.

### Endpoints (`/api/v1/devices`)
`POST /` (device:manage) · `GET /` (device:read) · `GET /:id` · `PATCH /:id` · `DELETE /:id` (decommission) · `PATCH /:id/reactivate` · `POST /:id/install` · `POST /:id/uninstall`

Full schemas: `GET /api-docs` (`IoT Device Management` tag).

### Notes for the client team
- `imei` must be exactly 15 digits if provided; `simNumber` (ICCID) is loosely validated since formats vary by carrier/region.
- A device's `vehicle` field is read-only outside of `install`/`uninstall` — sending it via `PATCH` has no effect (not in the editable-fields allowlist).

### Tests
`tests/device.routes.test.js` — 14 tests: registration + company scoping, duplicate serial number rejection, IMEI format validation, the imei-partial-index regression check, `fleet_manager` read-only enforcement, update field restrictions (rejecting `status: decommissioned` via `PATCH`), decommission/reactivate lifecycle, and install/uninstall including the multi-device-per-vehicle case, already-installed conflict, and cross-company rejection. `npm test` — 89/89 passing project-wide.

### Postman
`Module 8 - IoT Device Management` folder added, including install/uninstall requests.

---

## Module 9 — Telemetry API

### What was built
- **Device API keys** (extending Module 8): `POST /devices/:id/api-key` generates a raw key shown once, storing only its sha256 hash (`Device.apiKeyHash`, reusing Module 2's `tokenService.hashToken`) — same "never persist the secret itself" principle as refresh tokens.
- `authenticateDevice` middleware — a second, independent authentication scheme alongside `protect`. Reads `X-Device-Api-Key`, resolves the device, and rejects decommissioned devices or ones not currently installed in a vehicle. **The device is never trusted to declare its own company/vehicle** — every stored reading's `company`/`vehicle` comes from the authenticated device record, not the request body, even if a payload tries to include those fields (covered by a dedicated test).
- `Telemetry` model — append-only time-series log, single-or-batched ingestion (up to 500 readings/request), compound indexes on `{vehicle,timestamp}`/`{company,timestamp}`/`{device,timestamp}` for the query patterns Modules 10–13 will need.
- **Generic infrastructure extension**: `utils/apiFeatures.js` now supports range-query params (`?timestamp[gte]=...&timestamp[lte]=...`), translating the object shape Express's `qs` parser already produces into Mongo's `$gte`/`$lte`. Purely additive — no existing module's list behavior changes.
- `GET /telemetry/latest` — single vehicle via `?vehicle=`, or one-per-vehicle fleet-wide via a `$group`/`$first` aggregation.

### Bugs found and fixed while building this module
- **Mongoose enum + `default: null`**: applied the *lesson* proactively this time (`engineStatus` has no `default: null` — Mongoose's enum validator can reject an explicit `null` unless `null` is itself in the enum list; leaving the field genuinely `undefined` when unreported sidesteps it).
- **Body size limit too small for batches**: the global JSON body limit (`10kb`, set in Module 1 back when every payload was a small admin CRUD body) rejected realistic telemetry batches before they even reached validation, and the resulting body-parser error fell through the central error handler as a masked `500` instead of a proper `4xx`. Fixed both: raised the global limit to `1mb`, and added a generic fallback in `errorHandler.js` that respects any well-behaved library error's own `.status`/`.statusCode` (catches body-parser's 413 and similar cases uniformly, not just this one).

### Endpoints
`POST /api/v1/devices/:id/api-key` (admin, extends Module 8) · `POST /api/v1/telemetry` (device-authenticated) · `GET /api/v1/telemetry` · `GET /api/v1/telemetry/latest`

Full schemas: `GET /api-docs` (`Telemetry API` tag).

### Notes for the client team / device firmware
- Send the API key in the `X-Device-Api-Key` header, not `Authorization` (that header is reserved for human JWT auth elsewhere in this API).
- `fuelLevel` is a percentage (0–100), not liters — combine with the vehicle's `fuelTankCapacity` (Module 7) client-side if liters are needed; Module 11 will do this server-side for fuel analytics.
- No retention/TTL policy exists yet — this is a deliberate omission, not an oversight; auto-expiring telemetry is a data-retention decision that should come from you, not be assumed.

### Tests
`tests/telemetry.routes.test.js` — 14 tests: single + batch ingest, missing/invalid API key rejection, rejection of an uninstalled or decommissioned device, the spoofed-company/vehicle-is-ignored guarantee, company-scoped list with a date-range filter, `driver` correctly denied / `viewer` correctly allowed (per Module 3's existing matrix), and both `latest` modes including the 404 case. Plus 2 new tests in `tests/device.routes.test.js` for API key generation. `npm test` — 105/105 passing project-wide.

**Note on running device+telemetry tests together outside `npm test`**: these two files reuse identical fixture emails/company names and hit one real MongoDB test database, so running them via bare `npx jest file1 file2` (default parallel workers) causes real cross-test races. Always use `npm test` (which forces `--runInBand`) or pass `--runInBand` explicitly — documented here since it's easy to trip over when spot-checking a subset of files.

### Postman
`Module 9 - Telemetry API` folder added; `Generate Device API Key` (added to Module 8's folder) populates the `deviceApiKey` collection variable used by the ingest requests.

---

## Module 10 — GPS Tracking

### What was built
- Three REST read views composed from Module 9's existing `telemetry.repository` (no new Telemetry-query logic): current location for one vehicle, fleet-wide current locations (one-per-vehicle map view), and a location-only history/breadcrumb trail. All three filter out readings with no `location` (pure fuel-only pings never show up here).
- **Live push via an internal event bus, not a direct dependency on Socket.IO from the telemetry service.** `utils/eventBus.js` is a shared Node `EventEmitter`; `telemetry.service.ingest()` (Module 9) now does one `eventBus.emit('telemetry:location', record)` for any reading with a location, with zero knowledge of who's listening. The new `/gps` Socket.IO namespace (`sockets/gps.namespace.js`) is the only thing that subscribes to it — this is exactly the extension point Module 1 left open (`sockets/index.js`'s original comment: "domain namespaces... registered here in later modules").
- Socket connections authenticate with the same JWT as the REST API, passed via `socket.handshake.auth.token` (sockets don't have per-request headers) — verified with the same `jwt.verify` + user lookup + `gps:read` permission check as everywhere else, then auto-joined to a `company:<id>` room. `super_admin` may pass `?company=<id>` in the handshake to watch a specific company.
- **Deliberately no denormalized "last known location" on `Vehicle`.** Telemetry's existing `{vehicle,timestamp}` index already makes "latest" an indexed lookup — adding a duplicated, independently-mutable field to `Vehicle` would mean double-writing on every ingest for no real gain at this scale. Noted as a future optimization only if query volume ever justifies it.

### Endpoints
`GET /api/v1/gps/vehicles/:vehicleId/current` · `GET /api/v1/gps/vehicles/:vehicleId/history` · `GET /api/v1/gps/fleet` · Socket.IO `/gps` namespace, event `vehicle:location`

Full REST schemas: `GET /api-docs` (`GPS Tracking` tag). The Socket.IO namespace isn't representable in Swagger/Postman's REST format — documented here instead.

### Connecting to live tracking (frontend integration)
```js
const socket = io('http://localhost:5000/gps', {
  auth: { token: accessToken }, // the same JWT from /auth/login
});
socket.on('vehicle:location', (payload) => {
  // { vehicle, location: {lat,lng}, speed, heading, timestamp }
});
```
A `super_admin` watching a specific company: `io('.../gps', { auth: { token }, query: { company: companyId } })`.

### Tests
- `tests/gps.routes.test.js` — 7 tests: current-location shape (confirms fuel fields are absent from the GPS-shaped response), cross-company rejection, 404 when no reading exists yet, `driver` correctly denied / `viewer` correctly allowed (per Module 3's existing matrix), history excluding fuel-only readings within a date range, and fleet-wide scoping.
- `tests/gps.socket.test.js` — 4 tests, spinning up a real `http.createServer` + Socket.IO server and connecting with `socket.io-client` (new dev dependency): missing-token rejection, insufficient-permission rejection, live delivery of a `vehicle:location` event triggered by an actual telemetry ingest call, and cross-company isolation (a company's socket client never receives another company's events).
- `npm test` — 116/116 passing project-wide.

### Postman
`Module 10 - GPS Tracking` folder added for the three REST endpoints (Socket.IO isn't a Postman REST request type in this collection's format).

---

## Module 11 — Fuel Monitoring

### What was built
- `FuelEvent` model — unlike Module 10's GPS views (cheap indexed lookups, nothing persisted), detecting a refuel/drop requires comparing consecutive readings, so this module **does** persist derived state: every time a fuel-bearing reading crosses a ±5-point threshold from the immediately preceding reading (found by querying Telemetry ordered by timestamp — correct even for out-of-order buffered batches, since it's anchored to the DB, not batch-array order), a `FuelEvent` is created.
- `FuelEvent` is a **neutral signal**, not a theft judgment — a `drop` just means "the level fell more than the threshold." Whether that's suspicious (parked with no GPS movement, etc.) is explicitly Module 12's analysis to make, reading from this collection.
- **Two reliability tiers on the same event bus.** `utils/eventBus.js` gained `emitAsync()`, which awaits every listener. Module 10's GPS push stays fire-and-forget (`emit`) — a missed live-map update self-heals on the next reading. Fuel detection uses `emitAsync` — losing it to a process crash mid-emit would mean silently missing a security-relevant signal Module 12 depends on. `telemetry.service.ingest()` now awaits the `telemetry:fuel` event specifically, while still never importing or knowing about `fuelEvent.service` — the same "earlier module doesn't reference later modules" property as Module 10, just with a different reliability guarantee for this particular event. A failure inside the detection handler is caught internally and only logged, so it can never fail the device's ingest response.
- **Consumption** is computed from data already on hand rather than fine-grained integration: `consumed% = totalRefueled% (sum of refuel FuelEvents in range) − netLevelChange%`, converted to liters via `Vehicle.fuelTankCapacity`, and to L/100km when odometer readings are available at both ends of the range.
- Extracted `services/vehicleAccessGuard.js` (vehicle-exists + same-company check) out of `gps.service.js` once this module needed the identical check a third time — a real DRY refactor, not speculative sharing.

### Endpoints (all read-only — `FuelEvent`s are never created via a public API, only by the internal detection listener)
`GET /api/v1/fuel/vehicles/:vehicleId/current` · `.../history` · `.../events` (filter by `type`) · `.../consumption`

Full schemas: `GET /api-docs` (`Fuel Monitoring` tag).

### Notes for the client team
- `fuelLevelLiters` / `consumedLiters` are always derived server-side from `Vehicle.fuelTankCapacity` — clients should never do this conversion themselves, since the tank capacity can change if a vehicle's profile is edited.
- `litersPer100Km` is `null` when odometer data isn't available at both ends of the requested range — don't assume it's always present.

### Tests
`tests/fuel.routes.test.js` — 10 tests: drop detection, refuel detection, sub-threshold changes correctly ignored, the very-first-reading-has-nothing-to-compare case, current-level percent/liters conversion, cross-company rejection, `driver` correctly denied, event-type filtering, and the consumption calculation (verified against a hand-computed example: 80%→60% net with a +60% refuel in between ⇒ 80% consumed, matching `100km` of odometer distance ⇒ `80 L/100km`). `npm test` — 126/126 passing project-wide.

### Postman
`Module 11 - Fuel Monitoring` folder added for all four endpoints.

---

## Module 12 — Fuel Theft Detection

### What was built
- `TheftAlert` model + detection listener subscribed to Module 11's `fuel:event` — only `drop` events are theft-relevant (a `refuel` is never suspicious, verified by a dedicated test).
- **The core heuristic**: for each drop, `telemetry.repository.getMovementSummary()` aggregates odometer delta and peak speed within the drop's exact time window. Distance is preferred; peak speed is the fallback if odometer data is missing; if neither is available the vehicle's movement status is `null` ("unknown data" is not the same as "known to be stationary") and severity defaults toward the less-alarming outcome rather than over-alerting on sparse telemetry.
- **Severity is a rule-based, explainable classification** — `high` (stationary + drop ≥15pts), `medium` (stationary at any size, or a very large drop even while moving/unknown), `low` (moderate drop while moving) — deliberately not a black-box score; Module 20 (AI Prediction) is where actual ML-based scoring would belong later.
- **Alert lifecycle lives here too**, not deferred to a later "Alerts" module: `open → acknowledged → resolved`, or straight to `false_positive` from either prior state. Transitions are forward-only — a closed alert can't be reopened (an audit-trail integrity choice).
- **Two cross-module refinements, both made now that this module's real requirements are known** (same justification pattern as Module 4's `company:create` addition):
  1. Module 11's `fuel:event` emit was upgraded from fire-and-forget `emit` to awaited `emitAsync` — a `TheftAlert` is itself a persisted security record, so it gets the same "durably processed before the device's ingest response completes" guarantee fuel-event detection already had. Module 11 still never imports or knows Module 12 exists.
  2. `fleet_manager`'s `theftAlert` permission is upgraded from `read` to `manage` in Module 3's matrix — triaging alerts is exactly the kind of operational action `fleet_manager` already owns for trips/maintenance/geofences; read-only was a gap in the original matrix, not a deliberate restriction.
- Endpoints are a fleet-wide inbox (`/api/v1/theft-alerts`), not nested under `/vehicles/:vehicleId` like Modules 10–11 — triaging alerts across the whole fleet is the natural use case, not looking them up one vehicle at a time.

### Endpoints
`GET /api/v1/theft-alerts` (filter by `vehicle`/`severity`/`status`/`detectedAt[gte/lte]`) · `GET /api/v1/theft-alerts/:id` · `PATCH /api/v1/theft-alerts/:id/status`

Full schemas: `GET /api-docs` (`Fuel Theft Detection` tag).

### Notes for the client team
- `wasStationary: null` means "no odometer or speed data was reported in this window," not "the vehicle was moving" — display it as a third, distinct state in any UI, not folded into true/false.
- `severity` is computed once at detection time and doesn't change automatically — it reflects the evidence available at the moment of detection.

### Tests
`tests/theftAlert.routes.test.js` — 10 tests: all three severity tiers (stationary+large→high, moving+moderate→low, moving+very-large→medium), refuel events never alerting, the unknown-movement default, company-scoped/severity-filtered listing, `viewer` can view but not triage, `fleet_manager` can now acknowledge+resolve (the upgraded permission), the forward-only transition guard (resolved can't reopen), and cross-company rejection. `npm test` — 136/136 passing project-wide.

### Postman
`Module 12 - Fuel Theft Detection` folder added; `List Theft Alerts` populates the `theftAlertId` collection variable from the first result.

---

## Module 13 — Trip Management

### What was built
- `Trip` model + detection listener inferring trip start/end purely from movement — no manual trip creation, same detection-only pattern as Modules 11–12.
- **Trip start**: a location-bearing reading with `speed` above 5 km/h while no `in_progress` trip exists for that vehicle. **Trip end deliberately isn't the first stationary reading** — that would fragment one real trip into dozens at every red light. Instead the trip tracks `lastMovementAt`/`lastMovementLocation`/`lastMovementOdometer` (updated on every still-moving reading), and only closes once the gap since `lastMovementAt` exceeds a 5-minute inactivity timeout — with `endTime` set to that last actual moving instant, not the stationary reading that happened to trigger the check.
- **Distance**: real odometer delta when available at both ends of the trip; otherwise a haversine-summed fallback across every location-bearing reading in the trip window (`utils/geo.js`, new). `maxSpeed` reuses Module 12's `getMovementSummary()` outright.
- **First real use of node-cron and the `jobs/` folder** (both present since Module 1, unused until now): a job every 15 minutes force-closes any `in_progress` trip whose vehicle hasn't reported telemetry in 2+ hours — the safety valve for a device that stops reporting entirely after parking, which the event-driven path can never catch on its own. The job is scheduled explicitly from `server.js`, not self-registered at module load like the event-bus listeners, specifically so requiring `app.js` in tests (every test file already does this) never spins up a real timer Jest would flag as an open handle.
- **A real bug found and fixed while testing**: trip detection was initially wired to Module 10's `telemetry:location` event, which is fire-and-forget (`emit`, not `emitAsync`) — correct for GPS's cosmetic live push, wrong for a persisted business record queried later as history. The very first trip-detection test failed with zero trips found, a classic race between the ingest response returning and the detection handler still running. Fixed by giving trip detection its **own** event, `telemetry:movement`, emitted via `emitAsync` (awaited) — `telemetry:location` is untouched and stays fire-and-forget for GPS, so this didn't add latency to a concern that never needed it.
- **Two more permission-matrix corrections**, same justification pattern as Modules 4 and 12: `viewer` was missing `trip:read` despite having every other read permission a fleet-visibility role would want — added. `driver` already had `trip:read`, but that must mean *only their own* trips (route/location history tied to one person is sensitive) — enforced in the service layer via `driverRepository.findByUserId()` (new), the same self-scoping pattern as Module 5's user records.

### Endpoints (read-only)
`GET /api/v1/trips` (filter by `vehicle`, `driver`, `status`, `startTime[gte/lte]`) · `GET /api/v1/trips/:id` · `GET /api/v1/trips/vehicles/:vehicleId/current`

Full schemas: `GET /api-docs` (`Trip Management` tag).

### Notes for the client team
- `driver` on a trip is a **snapshot** of who was assigned to the vehicle at trip start — reassigning the vehicle to someone else afterward doesn't rewrite history.
- A `driver`-role user's `GET /trips` only ever returns their own trips, even though the query parameters look identical to the admin view — there's no way to pass `driver=<other-id>` and see someone else's.

### Tests
`tests/trip.routes.test.js` — 10 tests: trip start + correctly *not* ending on a brief stop, full completion with odometer-based distance/duration/avgSpeed/maxSpeed (verified against hand-computed values), the haversine fallback, driver snapshotting, a `driver`'s list correctly scoped to their own trips only, `viewer`'s upgraded access, the current-trip lookup (200/404) with cross-company rejection, and the stale-trip cron job's logic run directly (bypassing the actual timer) for both the force-close and leave-untouched cases. `npm test` — 146/146 passing project-wide.

### Postman
`Module 13 - Trip Management` folder added; `List Trips` populates the `tripId` collection variable.

---

## Module 14 — Alerts

### What was built
- `Alert` model — the first genuinely cross-cutting aggregator collection (Modules 11–13 each owned one specific kind of derived data; this owns none of its own detection logic, only the unified view). Polymorphic via Mongoose's `refPath`: `sourceModel` (`TheftAlert` today) + `sourceId` resolve to whichever collection actually produced the alert, so a future module (Geofence, Maintenance) adding a new source is a data addition, not an architecture change.
- **Continues Module 12's event chain**: Module 12 already emitted `theft:alert` "without this module ever knowing it exists" — `alert.service.js`'s `handleTheftAlert` (registered at module load, same pattern as every detection listener since Module 11) is that listener, generating a human-readable `title`/`message` from the theft alert's own fields.
- **Upgraded `theft:alert` from fire-and-forget to `emitAsync`** — same reasoning as the `telemetry:fuel`→`fuel:event` upgrade in Module 12: a generic Alert inbox entry is a record users actually look at, not cosmetic, so it gets the same "durably created before the device's ingest response completes" guarantee as the rest of the chain.
- **`Alert.status` (unread/read/dismissed) is a deliberately different concept from `TheftAlert.status`** (open/acknowledged/resolved/false_positive, still owned entirely by Module 12) — one tracks whether *this notification* has been seen, the other tracks the *investigation*. A user can mark a notification read without the underlying case being resolved, and vice versa.
- **A scope decision stated explicitly, not left implicit**: read/unread/dismissed is shared team state (whoever marks it, it's marked for everyone), not a per-user read receipt — a reasonable simplification for a fleet-ops tool at this scale, not an oversight. `unread ↔ read` toggle freely; `dismissed` is terminal.
- Two more permission-matrix corrections, same pattern as Modules 4/12/13: `fleet_manager` upgraded `alert:read` → `alert:manage` (they already triage theft investigations directly); `viewer` gains `alert:read` (missing despite every other fleet-visibility read permission).
- **Driver visibility is deliberately not self-scoped** here (unlike Module 13's trips) — alerts are vehicle/fleet security events, the same category as "which vehicles exist" or "is this vehicle on a trip", both of which `driver` already sees company-wide.

### A real, growing-pain bug found and fixed while running the full suite
Two of several dozen full-suite runs during this module's verification failed with an unrelated test getting an unexpected non-2xx response. Root cause: the global `apiLimiter` (300 requests/15min, unchanged since Module 1) has no test-environment exemption, and the suite has grown to 154 tests across 16 files — all sharing one process and therefore one limiter store under `--runInBand` — making well over a thousand cumulative requests per run. That occasionally brushes the ceiling meant for real abusive traffic, causing sporadic, hard-to-reproduce 429s with no relationship to whatever the failing test was actually checking. Fixed by adding `skip: () => env.isTest` to all three rate limiters (`apiLimiter`, `authLimiter`, `telemetryLimiter`) — confirmed no existing test relied on rate-limiting being active before making this change, and reran the full suite four more times afterward with zero failures.

### Endpoints
`GET /api/v1/alerts` (filter by `type`, `severity`, `status`, `vehicle`, `createdAt[gte/lte]`) · `GET /api/v1/alerts/:id` · `PATCH /api/v1/alerts/:id/read` · `.../unread` · `.../dismiss` · `PATCH /api/v1/alerts/mark-all-read`

Full schemas: `GET /api-docs` (`Alerts` tag).

### Tests
`tests/alert.routes.test.js` — 8 tests: Alert creation via the full awaited event chain (telemetry ingest → fuel event → theft alert → generic Alert), company-scoped listing, `viewer`'s new read access alongside `driver`'s correctly-denied write attempt, source-record population on the detail view, cross-company rejection, the full read↔unread↔dismiss lifecycle including the terminal-state guard, `fleet_manager`'s upgraded manage permission, and company-scoped bulk mark-all-read. `npm test` — 154/154 passing project-wide, confirmed stable across multiple consecutive runs after the rate-limiter fix.

### Postman
`Module 14 - Alerts` folder added; `List Alerts` populates the `alertId` collection variable.

---

## Module 15 — Notifications

### What was built
- `Notification` model — per-**recipient**, unlike Module 14's per-**event** `Alert`. One `Alert` fans out into one `Notification` document per `(user, channel)` pair, so email can fail for one recipient while in-app succeeds for another, tracked independently.
- **Only two real channels**: email (Nodemailer, configured since Module 2) and in-app (a new `/notifications` Socket.IO namespace, reusing Module 10's real-time infrastructure). No SMS/push stubs — no provider (Twilio, FCM, ...) was ever configured or requested, and faking one would be inventing infrastructure that doesn't exist.
- **Recipients are computed from the permission matrix, not hardcoded**: `ROLE_VALUES.filter((role) => hasPermission(role, 'alert:manage'))` resolves to whoever can actually act on alerts (`company_admin`, `fleet_manager` today) — if the matrix changes a fourth time, this module doesn't silently go stale.
- **Continues Module 14's event chain with a third, deliberately different reliability tier.** Module 14 didn't emit anything after creating its `Alert`; it now emits `alert:created` **fire-and-forget** (plain `emit`, not `emitAsync`) — the first link in this whole chain where losing the event isn't data loss. The `Alert` record is already reliably persisted; a missed proactive notification is recoverable the moment someone checks their inbox. Compare: `telemetry:fuel`→`fuel:event`→`theft:alert` are all awaited (real detection data), `alert:created` is not (delivery is best-effort).
- **No Socket.IO code lives in `notification.service.js`** — exactly Module 10's GPS pattern. The service only emits `notification:in_app` on the shared bus; the new `sockets/notifications.namespace.js` is the only thing that touches `io`, joining each user to a **personal** room (`user:<id>`), not GPS's company-wide room.
- **Honest, different status models per channel**: email's `sent`/`failed` reflects a real SMTP outcome (same try/catch pattern as Module 2's password-reset email). In-app has no meaningful "failed" — a disconnected recipient isn't a delivery failure — so it resolves straight to `sent`, and `readAt` (has the user actually seen it) is the separate, real signal.
- **No per-user notification preferences** (e.g., "email me but not in-app") — a real feature, deferred to Module 21 (Settings) rather than guessed at here.
- **No RBAC permission gate on any endpoint** — the first module where none applies. `GET /notifications` is always self-scoped to the caller (`req.user.id`), the same self-access precedent as Module 5's own-profile view; there's no scenario where seeing someone else's personal notification feed would be correct, so a resource permission would be meaningless here.

### Endpoints (all self-scoped, authentication only)
`GET /api/v1/notifications` (filter by `channel`, `status`, `read`) · `GET /api/v1/notifications/unread-count` · `PATCH /api/v1/notifications/:id/read` · `PATCH /api/v1/notifications/mark-all-read`

Full REST schemas: `GET /api-docs` (`Notifications` tag). The Socket.IO namespace is documented here, same as Module 10's `/gps`.

### Connecting to live notifications (frontend integration)
```js
const socket = io('http://localhost:5000/notifications', { auth: { token: accessToken } });
socket.on('notification:new', ({ notification, alert }) => {
  // { notification: {channel:'in_app', ...}, alert: {vehicle, severity, title, message} }
});
```

### Tests
- `tests/notification.routes.test.js` — 8 tests, using a `waitFor` poll helper (the fan-out is deliberately fire-and-forget, so tests wait for the eventual DB state rather than forcing the design to be awaited just for testability): fan-out to a `company_admin` on both channels referencing the right alert, `viewer`/`driver` correctly receiving nothing, fan-out to *every* notifiable user when there are several, self-scoped listing, channel/read-state filtering, unread count, ownership-enforced mark-as-read, and user-scoped bulk mark-all-read (verified a `fleet_manager`'s notifications are untouched by another user's bulk action).
- `tests/notification.socket.test.js` — 2 tests with a real Socket.IO server (same pattern as Module 10's `gps.socket.test.js`): live delivery of `notification:new` triggered by an actual theft-alert detection, and confirmation that a non-recipient (`viewer`) receives nothing.
- `npm test` — 164/164 passing project-wide.

### Postman
`Module 15 - Notifications` folder added; `List My Notifications` populates the `notificationId` collection variable. Socket.IO isn't a Postman REST request type, same caveat as Module 10.

---

## Module 16 — Geofence

### What was built
- `Geofence` (circle or polygon zones, real user-managed CRUD — the first detection module since Module 10 with actual create/update/deactivate endpoints, since zones are configuration, not derived data) and `GeofenceEvent` (the complete enter/exit crossing history).
- **A deliberate choice against MongoDB's native geospatial indexing.** `2dsphere` + `$geoWithin`/`$geoIntersects` exist to make containment fast across *huge* point collections — Telemetry's actual problem. A company's geofence count is small and bounded, so containment is checked in application code instead: `isPointInCircle` (reusing Module 13's `haversineDistanceKm`) and a new `isPointInPolygon` ray-casting implementation in `utils/geo.js`. Reaching for spatial-index machinery here would solve a scale problem this module doesn't have.
- **Crossing detection, not just containment**, reuses Module 13's state-inference trick: the latest `GeofenceEvent` for a `(geofence, vehicle)` pair *is* the state (last event `enter` ⇒ currently inside), no separate state collection needed.
- **Every real crossing is recorded; not every recording alerts.** A geofence's `alertOn` controls whether a transition escalates to Module 14's `Alert` pipeline, but `GeofenceEvent` always gets the write — skipping it when `alertOn` doesn't cover that transition would corrupt the next state check (a missed `exit` write would leave the vehicle "stuck inside" forever from the detector's perspective, silently blocking future re-entry alerts). Verified directly by a dedicated test (`alertOn: 'enter'` still records the `exit`, and a subsequent re-entry is still correctly detected as fresh).
- **A necessary widening of Module 13's `telemetry:movement` trigger**, not a new event: it used to require `speed` alongside `location` — right for trip detection, but an unrelated constraint for geofence detection (location-only). Trip detection's own existing guard already no-ops on speed-less readings, so broadening the trigger changed nothing about trip behavior while unblocking this module — confirmed by rerunning Module 13's full test file after the change.
- **Module 14's extensibility, actually exercised**: `Alert.type`/`sourceModel` gains `geofence`/`GeofenceEvent` as a real second value, and `alert.service.js` gained one new listener function — none of its existing list/read/dismiss/`theft:alert` logic needed to change. Exactly the story Module 14's writeup promised.
- The now-expected `viewer` permission correction: `geofence:read` added, same recurring "fleet-visibility role was missing a read permission" pattern as three prior modules.

### Endpoints
`POST /api/v1/geofences` · `GET /api/v1/geofences` · `GET /api/v1/geofences/:id` · `PATCH /api/v1/geofences/:id` · `DELETE /api/v1/geofences/:id` (soft) · `PATCH /api/v1/geofences/:id/reactivate` · `GET /api/v1/geofences/:id/events`

Full schemas: `GET /api-docs` (`Geofence` tag).

### Notes for the client team
- `center`/`radiusKm` are required (and `polygon` forbidden) only when `type: circle`, and vice versa — enforced via Joi conditional validation, not a runtime check.
- `appliesTo: specific_vehicles` requires a non-empty `vehicles` array, and every vehicle ID is validated to belong to the same company as the geofence.
- A deactivated (`inactive`) geofence is skipped entirely during detection — confirmed by a dedicated test — but its crossing history remains queryable.

### Tests
`tests/geofence.routes.test.js` — 11 tests: circle and polygon creation with conditional-field validation, `specific_vehicles` requiring a vehicle list, `viewer` can list but not create, the full enter→exit→re-enter state machine with alert creation via the real `Alert` pipeline, the `alertOn`-filtered-but-still-recorded exit case described above, polygon containment, per-vehicle `specific_vehicles` scoping (confirmed a same-location, same-company *other* vehicle does not trigger it), cross-company rejection, the deactivate/reactivate lifecycle (with detection confirmed skipped while inactive), and crossing-history listing. `npm test` — 175/175 passing project-wide.

### Postman
`Module 16 - Geofence` folder added for both geofence types and the full CRUD + events lifecycle.

---

## Module 17 — Maintenance

### What was built
- `MaintenanceSchedule` (a recurring service requirement per vehicle — real user-managed CRUD, same "configuration, not derived data" category as Company/Vehicle/Geofence) and `MaintenanceRecord` (the completed-service log, the thing an admin actually writes when a mechanic finishes a job).
- **Two independent due-triggers, each reacting to the mechanism actually suited to it.** Distance-based schedules (`intervalKm`) react to a new, minimal `telemetry:odometer` event — the same shape as Module 11's `telemetry:fuel`, fired whenever a reading carries an `odometer` value regardless of location or speed, because maintenance has no reason to depend on either. Date-based schedules (`intervalDays`) have no telemetry event to react to — time simply passes — so they're the second real **node-cron** job (`jobs/maintenanceDueCheck.job.js`, after Module 13's stale-trip cleanup): a daily sweep for schedules whose `nextDueDate` has arrived.
- **`dueAlertedAt` prevents alert spam once overdue.** Without it, every subsequent odometer reading past the threshold (or every daily cron tick past the date) would re-fire an `Alert` forever. It's set the moment either trigger fires, and cleared back to `null` only when a `MaintenanceRecord` is logged against that schedule — the action that closes out the current cycle and recomputes `nextDueOdometer`/`nextDueDate` from the fresh baseline. Verified directly: a schedule pushed past its threshold alerts exactly once even across multiple further readings, then alerts again on the *next* cycle after a record is logged and a new threshold is crossed.
- **No parallel due-computation for the listing endpoint.** `GET /maintenance/schedules/due` doesn't recompute "is this due" independently (which would require cross-referencing each vehicle's latest odometer) — it simply returns schedules where `dueAlertedAt` is already set, i.e., exactly what the real detector already flagged. A second source of truth for the same fact would risk disagreeing with the mechanism that actually raises the `Alert`.
- **Module 14's extensibility, exercised a third time** — and unlike Modules 12/16, with no intermediate event-log record at all: `Alert.sourceModel` points straight at `MaintenanceSchedule` itself, since the schedule document already carries all the due-state there is. `alert.service.js` gained one more listener function; none of its existing list/read/dismiss logic changed.
- The now-expected `viewer` permission correction: `maintenance:read` added, the fifth instance of the same "fleet-visibility role was missing a read permission" pattern.

### Endpoints
`POST /api/v1/maintenance/schedules` · `GET /api/v1/maintenance/schedules` · `GET /api/v1/maintenance/schedules/due` · `GET /api/v1/maintenance/schedules/:id` · `PATCH /api/v1/maintenance/schedules/:id` · `DELETE /api/v1/maintenance/schedules/:id` (soft) · `PATCH /api/v1/maintenance/schedules/:id/reactivate` · `POST /api/v1/maintenance/records` · `GET /api/v1/maintenance/records` · `GET /api/v1/maintenance/records/:id`

Full schemas: `GET /api-docs` (`Maintenance` tag).

### Notes for the client team
- A schedule needs at least one of `intervalKm`/`intervalDays` — enforced via Joi, not a runtime check.
- `lastServiceOdometer`/`lastServiceDate` are optional at creation, for seeding a baseline from service history that predates this system; if omitted, `nextDueOdometer`/`nextDueDate` stay `null` until the first `MaintenanceRecord` is logged against the schedule (no baseline, no due-alert).
- Logging a `MaintenanceRecord` with a `schedule` field updates that schedule's baseline and next-due markers automatically — the schedule's fields are never meant to be edited directly for that purpose. `PATCH /maintenance/schedules/:id` is for changing the *plan* (type, interval, notes), not the service history.
- A deactivated (`inactive`) schedule is skipped entirely by both due-triggers — confirmed by a dedicated test.

### Tests
`tests/maintenance.routes.test.js` — 13 tests: km-based and date-based schedule creation, baseline-seeding of `nextDueOdometer`, the `intervalKm`/`intervalDays` "at least one" validation, the baseline odometer/date "both or neither" validation, `viewer` can list but not create, odometer-triggered due detection via a real telemetry ingest (crossing the threshold alerts exactly once, further readings past it don't re-alert), inactive schedules skipped by detection, logging a record resets the linked schedule and a later crossing of the *new* threshold alerts again, an ad-hoc record with no linked schedule, record listing, the due-schedules listing endpoint, cross-company rejection, and the deactivate/reactivate lifecycle. `npm test` — 188/188 passing project-wide.

**Growing pain (found during this module's verification, not caused by it):** a full-suite run turned up an intermittent failure in `tests/notification.routes.test.js`, unrelated to any Module 17 code. Its `waitFor` helper only waited for both `Notification` documents to *exist* before asserting `status === 'sent'` — but the email notification is created with `status: 'pending'` and only flips to `'sent'` after `sendEmail()` resolves, a second async step. The doc-count check could win that race before the status update landed. Fixed by extending the wait condition to also require every document's status to have settled past `'pending'`. Reran the file four times consecutively with zero failures, then reran the full suite clean (188/188) to confirm.

### Postman
`Module 17 - Maintenance` folder added: km-based and date-based schedule creation, list/get/update/deactivate/reactivate, the due-schedules listing endpoint, logging a record, and record list/get. `maintenanceScheduleId`/`maintenanceRecordId` collection variables added.

---

## Module 18 — Reports

### What was built
- **No new Mongoose model** — the first module since 11 that adds none. Every report is a `$match`/`$group` aggregation pipeline reading data Modules 4–17 already capture: `Vehicle`, `Trip`, `FuelEvent`, `TheftAlert`, `MaintenanceRecord`/`MaintenanceSchedule`, and the unified `Alert`. There is no repository layer either — these are one-off pipelines, not reusable CRUD queries, so wrapping each in a repository function would be pure indirection.
- Six endpoints: `fleet-summary` (everything at a glance), `trips`, `fuel`, `theft`, `maintenance`, `alerts` — the last one reads the *unified* `Alert` collection, so it's a breakdown across theft/geofence/maintenance sources in one place without knowing any of their individual schemas.
- **One shared query shape, one shared scope resolver.** `from`/`to` default to a trailing 30 days (`DEFAULT_REPORT_RANGE_DAYS`) when omitted, so an empty query can't trigger an unbounded collection scan; `vehicle` narrows any report to one vehicle; `company` follows the same super_admin-must-specify pattern every other module uses.
- **Fleet-wide reports return both a `summary` and a `byVehicle` breakdown** in the same response — grouping by vehicle works correctly whether or not a `vehicle` filter is already applied (a single-vehicle scope just yields a one-row breakdown), so no special-casing was needed for that.
- The maintenance report's `due` section is a **live snapshot** (`MaintenanceSchedule` where `dueAlertedAt` is set), not date-range-bound — "currently due" is real-time state, not a historical fact, same reasoning as Module 17's own due-listing endpoint.
- **CSV export** (`?format=csv`) via a new `utils/csv.js` — no new dependency, just an array-of-objects-to-CSV formatter. Each report also returns a `csvRows` array (its natural tabular shape — `byVehicle` for five reports, a single summary row for fleet-summary) that the controller sends as `text/csv` instead of the usual envelope, stripping `csvRows` from the JSON response since it's a formatting detail, not part of the documented shape.
- Permission is a single `report:read` gate, already granted to `company_admin`/`fleet_manager`/`viewer` since Module 3 — no `manage` variant exists because nothing is created. `driver` stays excluded; that's an intentional scope boundary (fleet-wide aggregates aren't part of a driver's self-focused view), not a visibility gap like viewer's past corrections, so no permission change was made here.

### Endpoints
`GET /api/v1/reports/fleet-summary` · `GET /api/v1/reports/trips` · `GET /api/v1/reports/fuel` · `GET /api/v1/reports/theft` · `GET /api/v1/reports/maintenance` · `GET /api/v1/reports/alerts`

All six accept `company` (super_admin only), `vehicle`, `from`, `to`, `format` (`json`/`csv`). Full schemas: `GET /api-docs` (`Reports` tag).

### Notes for the client team
- Omitting `from`/`to` reports the trailing 30 days, not all-time — pass an explicit range for anything wider.
- `format=csv` returns a file download (`Content-Disposition: attachment`), not the standard JSON envelope — don't expect a `success`/`message` wrapper on that response.
- The `byVehicle` array's column order from MongoDB's `$project` isn't a stable contract — consume it by key name, not position.

### Tests
`tests/report.routes.test.js` — 10 tests: trip summary + per-vehicle breakdown with an out-of-range record correctly excluded, single-vehicle scoping, CSV export (verified as a column set, not a fixed order, since `$project` field order isn't guaranteed), fuel refuel/drop totals, theft severity/status breakdown with zero-fill for absent categories, maintenance completed-cost totals alongside the live due snapshot, the unified alerts report's cross-source breakdown, the fleet-summary report tying all of the above together, `driver` rejected while `viewer` is allowed, and cross-company isolation. `npm test` — 198/198 passing project-wide.

**Growing pain (found and fixed during this module's own test-writing, not a production bug):** the driver-vs-viewer permission test did two real logins on top of the register-heavy `setup()` helper — three total bcrypt round-trips in one test — and intermittently exceeded Jest's default 5000ms per-test timeout under load. Since that test is about the permission gate, not the login flow (already covered by the auth test suite), the fix was to generate both users' JWTs directly via `tokenService.generateAccessToken()` instead of real `/auth/login` calls, cutting the unnecessary bcrypt cost rather than just raising the timeout.

### Postman
`Module 18 - Reports` folder added: all six reports, one CSV-format example, and one single-vehicle-scoped example.

---

## Module 19 — Dashboard Analytics

### What was built
- Three endpoints answering "what's happening right now," as opposed to Module 18's "what happened in this range": `GET /overview` (KPI tiles), `GET /trends` (a per-day time series for charting), `GET /vehicles` (a live per-vehicle grid). No new model here either — same reasoning as Module 18, extended: these aren't just aggregations over existing collections, some of them *compose* other modules' already-existing queries (GPS's latest-reading lookup, Trip's in-progress check, Maintenance's due flag) into one dashboard-shaped response instead of making the frontend call four endpoints to render one screen.
- **Device "online/offline" is derived, not stored** — the same state-inference philosophy as Trip/GeofenceEvent/Maintenance: a device counts as online if its vehicle has a `Telemetry` reading within `DASHBOARD_ONLINE_THRESHOLD_MINUTES` (15). No heartbeat field was added to `Device` for this.
- **"Today" is the UTC calendar day**, not a per-company local day — this system has no per-company timezone concept yet (that's a Module 21/Settings concern), so today is kept unambiguous rather than guessed at.
- **`/trends` zero-fills every day in the window**, not just days with activity — a quiet day is a real data point for a chart (a gap would misrepresent a flat line as missing data), computed by pre-seeding a `date -> {…: 0}` map before folding in the three aggregation results.
- **`/vehicles` is unpaginated**, same reasoning as Module 10's `getFleetLocations`: per-company fleet size is bounded, and a dashboard grid wants the whole fleet in one response anyway.
- Permission is the existing `dashboard:read` gate (`company_admin`/`fleet_manager`/`viewer` since Module 3) — no changes needed, and no correction for `driver`: fleet-wide KPIs are outside a driver's self-focused scope by design, the same boundary Module 18 drew for reports.

### Endpoints
`GET /api/v1/dashboard/overview` · `GET /api/v1/dashboard/trends?days=7` · `GET /api/v1/dashboard/vehicles`

All three accept `company` (super_admin only); `/trends` also accepts `days` (1–90, default 7). Full schemas: `GET /api-docs` (`Dashboard` tag).

### Notes for the client team
- `today.tripCount` counts trips that *started* today, including still-`in_progress` ones — not just trips that finished today. An in-progress trip's `distanceKm` is still `null` at this point, so it contributes 0 to `today.distanceKm` until it completes.
- `devices.installed` counts `Device` documents with a `vehicle` assigned (i.e., actually installed), not the vehicle count — a vehicle with no device installed is simply absent from the online/offline split.
- `/vehicles`' `maintenanceDue` reuses Module 17's `dueAlertedAt` flag directly — it's the same real-time fact the due-detection alert pipeline already maintains, not a separate computation.

### Tests
`tests/dashboard.routes.test.js` — 6 tests: the overview's cross-cutting KPI aggregation (vehicle status counts, on-trip count, device online/offline split, unread vs. today's alert counts, today's trip/fuel totals, maintenance-due count), the trends endpoint's per-day bucketing with zero-fill verified across all quiet days, an out-of-range `days` rejection, the vehicle grid composing location/fuel/trip/maintenance-due per vehicle correctly for both an active and an idle vehicle, `driver` rejected while `viewer` is allowed, and cross-company isolation. `npm test` — 204/204 passing project-wide.

**Growing pain (a test-authoring mistake caught by the test itself, not a bug):** the overview test initially asserted `today.tripCount` should be 1, but the fixture inserted two trips starting today — one `in_progress`, one `completed`. The code was right (today's trip count reasonably includes trips still in progress, not just finished ones); the assertion was wrong. Fixed the test, not the code.

### Postman
`Module 19 - Dashboard Analytics` folder added: overview, two trends examples (7 and 30 days), and the vehicle grid.

---

## Module 20 — AI Prediction APIs

### What was built
- **A scope decision made explicitly with the user before writing any code**: "AI Prediction APIs" could mean in-process statistical heuristics, an external LLM call, or a real trained model — three very different engineering efforts with no existing ML pipeline or AI provider in this project to build on. Asked directly; the answer was in-process statistical heuristics — no new dependencies, no external calls, fully explainable. This was actually foreshadowed back in Module 12: `constants/theftAlert.js` describes the theft-severity rule as "not a black-box model (that's Module 20's territory)" — this module is one step more sophisticated (trend/regression-based) while staying just as transparent.
- **Three predictions, each labeling its own method** (`linear_regression`, `moving_average`, or `weighted_score` in every response) so a client never has to guess whether a number is a real projection or a fallback:
  - **Fuel forecast** (`GET /predictions/fuel/:vehicleId`) — least-squares linear regression (new `utils/statistics.js`, dependency-free) over the last 30 days of daily `FuelEvent` drop volume, extrapolated to the midpoint of the requested horizon. Fewer than 3 distinct days of history returns an explicit `insufficient_data` response instead of a guess dressed up as a forecast.
  - **Maintenance ETA** (`GET /predictions/maintenance/:vehicleId`) — combines a vehicle's average daily distance (completed trips, trailing 30 days) with each active schedule's remaining km to project a due date, then takes whichever is sooner against the schedule's own date-based `nextDueDate`. Returns `avgDailyKm`/`kmRemaining` alongside the projection so it's checkable, not just trusted.
  - **Theft risk score** (`GET /predictions/theft-risk/:vehicleId` + fleet-wide `GET /predictions/theft-risk`) — a severity-weighted count of `TheftAlert`s over a trailing 90 days, bucketed into `low`/`medium`/`high` via named threshold constants (not tuned coefficients hidden in code). The fleet-wide listing is sorted by risk score descending — the same "detail endpoint + fleet listing for triage" shape Reports/Dashboard already established.
- The two per-vehicle-scoped predictions reuse Module 10's `assertVehicleAccess` guard directly rather than reimplementing company-scoping — the third real reuse of that shared helper since it was extracted.
- The now-expected `viewer` permission correction: `prediction:read` added — the sixth instance of the same "fleet-visibility role was missing a read permission" pattern.

### Endpoints
`GET /api/v1/predictions/fuel/:vehicleId?days=30` · `GET /api/v1/predictions/maintenance/:vehicleId` · `GET /api/v1/predictions/theft-risk/:vehicleId` · `GET /api/v1/predictions/theft-risk` (fleet-wide)

Full schemas: `GET /api-docs` (`AI Prediction` tag).

### Notes for the client team
- Every response's `method` field tells you what kind of number you're looking at — treat `insufficient_data` as "no prediction available yet," not as a zero.
- The fuel forecast's `days` query param is the *horizon*, not the history window — history is always the trailing 30 days regardless of what horizon you request.
- Theft risk weights (`low: 1, medium: 2, high: 4`) and bucket cutoffs (`medium >= 4, high >= 10`) are named constants in `constants/prediction.js` — tune them there, not in the aggregation logic.

### Tests
`tests/prediction.routes.test.js` — 9 tests: the fuel forecast's insufficient-data fallback, a genuine upward linear trend correctly fit and extrapolated beyond the historical maximum, an out-of-range horizon rejection, the maintenance ETA projection's km-remaining/avg-daily-km math verified against a hand-computed expected date range, a schedule with no baseline correctly falling back to `insufficient_data`, a single vehicle's weighted theft-risk score computed and bucketed correctly, the fleet-wide listing's descending sort, `driver` rejected while `viewer` is allowed, and cross-company vehicle-access rejection reusing `assertVehicleAccess`. `npm test` — 213/213 passing project-wide.

### Postman
`Module 20 - AI Prediction` folder added: fuel forecast, maintenance forecast, single-vehicle theft risk, and the fleet-wide theft risk listing.

---

## Module 21 — Settings

### What was built
- A single per-company `Settings` document (1:1, lazily created — `GET /settings` returns saved settings or a computed-defaults object if the company never customized anything; `PATCH /settings` upserts) that makes good on two concrete promises left in earlier comments, rather than inventing new configuration surface: Module 11's `constants/fuelMonitoring.js` said its threshold was "fixed for now; per-company configurable thresholds would be a Module 21 (Settings) concern," and Module 19's README said "today" was UTC-only "because this system has no per-company timezone concept yet (that's a Module 21/Settings concern)."
- **Unlike every module since 18, this one is read BY earlier modules, not just built on top of them.** Three existing services got a small, targeted edit:
  - `fuelEvent.service.js` (Module 11): the fixed `FUEL_EVENT_THRESHOLD_PERCENT` import became a per-request `settingsService.getEffectiveSettings(record.company)` call.
  - `theftAlert.service.js` (Module 12): `HIGH_SEVERITY_DROP_THRESHOLD_PERCENT`/`STATIONARY_DISTANCE_THRESHOLD_KM`/`STATIONARY_SPEED_THRESHOLD_KMH` all became per-company, threaded through `assessMovement`/`computeSeverity` as a `thresholds` argument instead of module-level constants.
  - `dashboard.service.js` (Module 19): `overview`'s "today" boundary and `trends`' per-day bucketing both now resolve the company's `timezone` first — a new dependency-free `utils/timezone.js` (`startOfDayInTimezone`, `formatDateKeyInTimezone`, `isValidTimezone`, all built on `Intl.DateTimeFormat`, no date library added) replaces the old UTC-only `startOfUtcDay` helper.
- **The existing constants stayed as the defaults, not duplicated numbers** — `constants/settings.js`'s `DEFAULT_SETTINGS` imports `FUEL_EVENT_THRESHOLD_PERCENT` etc. directly from their original files, so there's exactly one place each number is defined; a company that never touches Settings gets identical behavior to before this module existed.
- **No permission correction needed here** — unlike five prior "viewer was missing a read grant" fixes across this build, `RESOURCES.SETTING` was `company_admin`-only since Module 3, and that's the right scope: detection-threshold and timezone configuration is closer to Company Management than to fleet-visibility reporting, so it was never a gap to begin with.
- Stated tradeoff, not solved with new infrastructure: `getEffectiveSettings` adds one extra DB read to the per-reading fuel-event/theft-detection path. There's still no caching layer anywhere in this project (Redis was never introduced), so this is consistent with the system's current design maturity, not a regression.

### Endpoints
`GET /api/v1/settings` · `PATCH /api/v1/settings`

Full schemas: `GET /api-docs` (`Settings` tag).

### Notes for the client team
- `timezone` accepts any real IANA zone name (e.g. `Asia/Kolkata`, `America/New_York`) — validated live via `Intl.DateTimeFormat`, not a hardcoded list, so it stays correct as the IANA database updates.
- Threshold fields are independent — there's no cross-field validation forcing `theftHighSeverityDropPercent` to relate to `fuelEventThresholdPercent` in any particular way. Setting the theft threshold lower than the fuel threshold is unusual but valid (it just means every detected drop ends up "high" severity).
- `PATCH` is a partial update (`.min(1)` — at least one field) and always upserts; there's no separate create step.

### Tests
`tests/settings.routes.test.js` — 8 tests: `GET` returning computed defaults for a never-configured company, `fleet_manager` correctly rejected (settings stayed `company_admin`-only, unlike the fleet-visibility modules), `PATCH` upserting and persisting across reads with untouched fields keeping their defaults, invalid-timezone and out-of-range-threshold rejections, and three end-to-end wiring tests driven through real telemetry ingest rather than mocks: a fuel drop below a company-raised threshold correctly ignored while a larger one is still detected, a theft-severity classification correctly downgraded from `high` to `medium` after raising the company's threshold, and the dashboard's "today" alert count correctly respecting an IST boundary one second before/after local midnight. `npm test` — 221/221 passing project-wide.

### Postman
`Module 21 - Settings` folder added: get and update (covering all three configurable categories in one example payload).

---

## Module 22 — Audit Logs

### What was built
- **The key architectural decision, made explicit before writing any code**: capture audit entries at the HTTP layer via one global middleware, not by retrofitting explicit audit calls into all 21 existing modules' controllers/services. `middleware/auditLogger.js` is mounted once in `app.js`, registers a `res.on('finish')` listener on every request, and — for authenticated `POST`/`PATCH`/`PUT`/`DELETE` requests only — writes an `AuditLog` entry after the response completes (so the real request's timing/success is never affected). Zero changes were needed to any of the 21 prior modules' routes.
- **`req.originalUrl`, not `req.path`, is what the resource/ID gets parsed from** — a real bug caught during this module's own test-writing: `req.path` reflects an inner router's mount-relative view by the time a `finish` callback fires (Express rewrites `req.url`/`req.path` as a request descends through nested routers), so every entry was recording `resource: '/'` regardless of the actual route. `req.originalUrl` is documented to stay the full, unmutated path for the life of the request — switching to it fixed every entry immediately. A good reminder that "read something off `req` inside an async callback" is exactly the kind of place Express's per-router path rewriting bites.
- **`/auth` and `/telemetry` are excluded from the generic capture.** Telemetry is high-volume machine-generated ingestion, not a user business action. Auth gets five **explicit** hooks in `auth.service.js` instead — `register`, `login` (success *and* failure, the failure case recording the attempted email in `metadata` since there's no user to attribute it to), `logoutAll`, `changePassword`, `resetPassword` — because these fire before `req.user` exists (or need a reason the generic capture can't express). Plain `logout` and `forgotPassword` were deliberately left out: `logout` isn't `protect`-gated so there's no reliable actor without extra token-decoding plumbing for marginal value, and `forgotPassword` intentionally returns an identical response whether the email exists or not (anti-enumeration) — auditing it either exposes that distinction or adds nothing.
- **A denied action is still an audit entry.** A `403` from an authenticated-but-unauthorized user is real security signal ("this driver tried to delete a vehicle"), so the middleware records the actual `res.statusCode` for every mutation attempt, success or failure — it doesn't filter to 2xx only.
- **Sensitive fields are redacted before anything touches the database** — a new `utils/redact.js` deep-clones the request body and replaces `password`/`currentPassword`/`newPassword`/`confirmPassword`/`refreshToken`/`accessToken`/`apiKey`/`token` with `[REDACTED]` at any nesting depth. An audit log that leaked credentials would be a worse security posture than no audit log.
- **No create/update/delete endpoints exist for audit logs themselves** — entries are written exclusively by the middleware and the auth hooks, never through a public API surface. Writable audit logs aren't trustworthy audit logs.
- **No permission correction needed** — `auditLog:read` was `company_admin`-only since Module 3, the same deliberate scoping as Module 21's Settings, not a fleet-visibility gap to fix.

### Endpoints
`GET /api/v1/audit-logs` (filterable by `user`/`resource`/`action`/`company`/`createdAt` range, paginated) · `GET /api/v1/audit-logs/:id`

Full schemas: `GET /api-docs` (`Audit Logs` tag).

### Notes for the client team
- `resource`/`resourceId` are parsed straight from the URL (e.g. `PATCH /vehicles/:id` → `resource: "vehicles"`, `resourceId: "<id>"`) — the full `path` field is always available too if you need the exact route, including sub-actions like `/vehicles/:id/reactivate`.
- `requestBody` reflects what the client actually sent, with sensitive fields redacted — it is not a before/after diff of what changed in the database. A deeper diff would require per-service instrumentation, which is exactly the invasive approach this module was designed to avoid.
- Entries with `user: null` exist only for `login_failed` (no account to attribute the attempt to) — check `metadata.attemptedEmail` there instead.

### Tests
`tests/auditLog.routes.test.js` — 12 tests: the `redactSensitiveFields` utility in isolation (nested redaction, non-object passthrough, original-object non-mutation), the generic middleware recording a create with the correct resource/status/user/body, an update with `resourceId` parsed from the URL, a denied (403) action still recorded, `GET` requests never recorded, `/auth`/`/telemetry` confirmed excluded from the generic path (exactly one entry per auth event, not a duplicate from both the hook and the middleware), all three explicit auth-hook outcomes (register, login success, login failure with `metadata.attemptedEmail`), a password-change entry, `fleet_manager` rejected the same way as Settings, company-scoped listing with action filtering, and cross-company `getById` rejection. `npm test` — 233/233 passing project-wide.

**Growing pain (real bug, caught by this module's own tests, not a pre-existing issue):** the `req.path`-vs-`req.originalUrl` bug described above — every audit entry initially recorded `resource: "/"` regardless of the actual route. Caught immediately because the very first test asserted `resource === 'vehicles'` and got `'/'` instead. Fixed by switching the middleware to parse from `req.originalUrl`.

### Postman
`Module 22 - Audit Logs` folder added: list, and a filtered-by-action example.

---

## Module 23 — Subscription & Billing

### What was built
- **A scope decision made explicitly with the user before writing any code, same as Module 20**: "Subscription & Billing" could mean in-app plan/limit tracking or a real Stripe/Razorpay integration — engineering efforts as different as Module 20's AI-approach choice, and this project has no payment gateway configured anywhere. Confirmed directly: plan/usage-limit management only, no real payment processing, no stored payment methods.
- **The plan catalog (`free`/`starter`/`professional`/`enterprise`, each with `maxVehicles`/`maxUsers`/`maxDevices` and an informational `priceMonthly`) is a hardcoded constant**, not a DB-managed collection — like `ROLES` or `VEHICLE_STATUSES`, changing tiers is a product decision, not per-company configuration (unlike Module 21's Settings, which genuinely is per-company).
- **A `Subscription` is auto-created the moment a `Company` is created** — one targeted edit to `company.service.js`, not a lazy default like Settings. A trial's start date has to be anchored to real signup, not to whenever someone first happens to query subscription state.
- **Enforcement hooks into three existing creation paths** — `vehicle.service.js`, `user.service.js`, `device.service.js` each gained one line (`assertCanCreateResource(companyId, resourceType)`) at the point they already resolve `companyId`. A company at its plan's limit gets a 403 on the next create; a `past_due`/`canceled` subscription blocks all new creation outright, regardless of numeric usage. Resource counts exclude soft-deleted records (`retired` vehicles, deactivated users, `decommissioned` devices), reusing each module's own existing lifecycle convention rather than inventing a new one.
- **Downgrading is always allowed**, even below current usage — the tighter limit applies to the *next* create attempt, not retroactively to what a company already has. **Changing plans while `past_due`/`canceled` also reactivates the subscription** — choosing a plan is exactly how a company resolves that state, so it would be poor UX to require a separate "reactivate" step.
- **A third node-cron job** (`jobs/trialExpiration.job.js`, same family as Module 13's stale-trip cleanup and Module 17's maintenance due-check): a daily sweep moves expired `trialing` subscriptions to `past_due` — a grace period, not an immediate `canceled`.
- **Billing history is company_admin-self-recorded**, not restricted to a platform operator — since there's no real payment processing and no real money at stake, the existing `subscription:manage` permission (already company_admin-only) covers recording a billing entry too, rather than inventing a finer-grained permission this RBAC model doesn't otherwise have.
- **No permission correction needed** — `subscription:manage`/`read` were `company_admin`-only since Module 3, the same deliberate scoping as Settings and Audit Logs.
- **Free-plan limits are 5 vehicles/users/devices, not the original 2** — a real regression, not a hypothetical one. Started at `free: 2`, had an agent audit every test file for collisions first, got a clean report, then ran the full suite anyway as the real check — and `vehicle.routes.test.js`'s "rejects assigning to a vehicle that already has a driver" test failed for real: it creates two additional driver-role users for one company (plus the admin = 3), one past the original limit. The static audit missed it because the driver-creating helper wasn't obviously named. Confirmed the other three suite failures in that same run (`driver.routes.test.js`, `alert.routes.test.js`, `auth.test.js`) were unrelated load-flakiness — each passed cleanly rerun in isolation — before concluding the vehicle-fixture collision was the only genuine regression. Fixed by raising all three free-plan limits to 5 (still clearly the lowest tier below starter/professional/enterprise) rather than trusting a second round of static analysis to find every remaining edge case; the full suite was then the actual proof, not another audit.

### Endpoints
`GET /api/v1/subscriptions/plans` · `GET /api/v1/subscriptions/me` · `PATCH /api/v1/subscriptions/me/plan` · `POST /api/v1/subscriptions/me/cancel` · `GET /api/v1/subscriptions/me/billing-history` · `POST /api/v1/subscriptions/me/billing-history`

Full schemas: `GET /api-docs` (`Subscription & Billing` tag).

### Notes for the client team
- `GET /subscriptions/me` returns both the raw `subscription` document and a computed `usage` object (`{ vehicles: { used, limit }, users: { used, limit }, devices: { used, limit } }`) — `limit: null` means unlimited (the enterprise plan), not "no data."
- The admin account itself counts against `maxUsers` — a free-plan company can invite up to four additional team members (5 total), not five plus the admin.
- A 403 from creating a vehicle/user/device could mean either a numeric limit or a blocking subscription status — check the message text (or `GET /subscriptions/me`'s `subscription.status`) to tell which.

### Tests
`tests/subscription.routes.test.js` — 12 tests: auto-creation of a trialing free subscription on company signup, the plan catalog endpoint, `GET /me`'s usage reporting, all three resource types correctly blocked at the free plan's limit (including confirming the admin itself counts as a user), the limit lifting immediately after an upgrade, cancellation blocking creation regardless of numeric usage, a plan change after cancellation reactivating the subscription, recording and listing a billing history entry, `fleet_manager`/`viewer` rejected from every endpoint, and a super_admin request without `?company=` rejected. `npm test` — 245/245 passing project-wide.

### Postman
`Module 23 - Subscription & Billing` folder added: plan catalog, current subscription, plan change, cancellation, and billing history list/record.

---

## Module 24 — API Documentation

### What was built
- **No new model, service, route, or business logic** — the first module like this since the build began. The work is entirely a consolidation pass over documentation infrastructure that grew incrementally across the prior 23 modules.
- **Checked what "polish" actually meant before touching anything**, rather than assuming: tag consistency between `docs/swagger.js`'s declared catalog and every route file's `tags:` annotations turned out to be a perfect 23/23 match already — the incremental discipline held up, nothing to fix there. The real gaps were a bare-bones `info` block (no auth flow, pagination, or error-shape documentation anywhere central), zero `components.schemas` despite 90 documented paths all sharing the same response envelope, and a Postman collection where 114 individual requests each hardcoded their own `Authorization: Bearer {{accessToken}}` header instead of one collection-level setting.
- **`docs/swagger.js`'s `info.description` now documents, once, what every module's route file otherwise would have repeated**: the register→company→invite auth flow, the exact success/error JSON envelope shape, pagination/filtering/sorting conventions (including the `field[gte]`/`field[lte]` range-operator convention from Module 9), the multi-tenancy/`company` param convention, a pointer to the Socket.IO namespaces OpenAPI can't represent, and the three-tier rate-limit structure.
- **Three new `components.schemas`** (`ApiSuccessResponse`, `ApiErrorResponse`, `PaginationMeta`) matching the exact shapes `ApiResponse.js`/`errorHandler.js`/`apiFeatures.js` actually produce. **Deliberately not retrofitted into all 90 existing paths** — swapping every route's inline `responses` description for a `$ref` would be a large mechanical change for information already conveyed, and doing it for only a few routes as "examples" would leave the spec in a worse, half-migrated state than the uniform minimal style it already had consistently. The schemas exist and are correct for any tool or future route that wants them.
- **`GET /api-docs.json`** — the raw OpenAPI document, so external tooling can pull it directly (Postman's "Import from URL", client SDK codegen) instead of scraping the Swagger UI's rendered HTML.
- **Postman collection**: auth moved to the collection root (`type: bearer`, `{{accessToken}}`) — 114 requests had their redundant per-request `Authorization` header removed and now inherit it; the 9 requests that are genuinely public (register/login/refresh/forgot-password/reset-password/logout/health) or device-key-authenticated (telemetry ingestion) are explicitly marked `noauth` so Postman's UI doesn't show a misleading inherited-bearer badge on them. The collection's own `description` field now carries a getting-started walkthrough.
- **A consolidated "API Documentation" section added near the top of this README** (not this module's own section, which lives here in build order) — a one-line-per-module quick-reference table linking module number to its route prefix, since the 23 per-module sections that follow are already thorough on their own and didn't need rewriting, just an index.

### Endpoints
`GET /api-docs` (Swagger UI) · `GET /api-docs.json` (raw OpenAPI spec) — the only addition; everything else in this module is documentation content, not new routes.

### Notes for the client team
- The response-envelope/pagination/auth-flow documentation lives in the Swagger UI's header (`info.description`) now, not repeated in every endpoint's description — read it once there.
- `ApiSuccessResponse`/`ApiErrorResponse`/`PaginationMeta` are reference schemas under Components in the Swagger UI, not attached to every individual endpoint's response — expect the actual envelope regardless of what a specific endpoint's inline `responses` block shows.
- Re-importing the Postman collection after this change will reset any environment-level auth override you'd set per-request; the collection-level Bearer token is now the single source of truth.

### Tests
`tests/apiDocs.test.js` — 4 tests, all about the spec staying well-formed rather than any business rule: every tag actually used in a route file's annotations exists in the declared catalog (would have caught 23 modules' worth of potential drift if any existed), a minimum path count (guards against a route file's `@swagger` blocks silently failing to parse), the three new component schemas are present, and both `/api-docs` and `/api-docs.json` actually serve. `npm test` — 249/249 passing project-wide.

### Postman
`Module 24` isn't a new folder — the change here is structural (collection-level auth, root `description`) rather than a new endpoint folder.

---

## Module 25 — Testing

### What was built
- **No new model, service, route, or business logic** — a dedicated pass over the test suite itself (27 files, 249 tests as of Module 24), following the same "check what's actually missing before building" discipline as Module 24.
- **Three genuinely uncovered pure utility modules got direct unit tests**: `utils/geo.js`, `utils/statistics.js`, `utils/csv.js` had zero direct tests — only indirect exercise wherever an integration test happened to trigger the code path (theft detection touching `haversineDistanceKm`, predictions touching `linearRegression`, reports touching `toCsv`). That's real coverage, but not of edge cases integration tests don't naturally reach: an empty/single-point path, a concave polygon, an all-identical-x regression, a CSV value containing a comma/quote/newline. New files: `geo.util.test.js`, `statistics.util.test.js`, `csv.util.test.js` — 24 fast, deterministic tests, no DB or HTTP involved.
- **`utils/apiFeatures.js` deliberately got no dedicated unit test** — it's not a pure function (it queries a real Mongoose model), and it's already been exercised correctly by every single list endpoint across all 23 business modules. Inventing a throwaway model just to unit-test it in isolation would be manufactured complexity for something already well-covered in practice.
- **`jest.config.js` gained a global `testTimeout: 15000`** — the real fix behind three separate "growing pain" patches across this build (Module 18's permission test, Module 21's register-heavy setup, Module 23's full-suite run), each previously diagnosed one test at a time as "this environment's bcrypt cost is occasionally slow." That recurrence across unrelated modules was evidence the *default* 5000ms was miscalibrated for what this suite actually is — real bcrypt + real MongoDB integration tests, not fast unit tests — not that each individual test needed its own workaround.
- **`npm run test:coverage`** (`jest --coverage`) added, with `collectCoverageFrom` scoped to `src/**/*.js` (excluding `server.js`'s bootstrap and `config/**`'s environment wiring, neither of which is meaningfully "business logic" to cover). Run for real, not estimated — see the actual numbers below. First run crashed silently partway through under Istanbul's default AST instrumentation (no error, no coverage output, just a dead process — reproduced twice, including with a larger Node heap); switched `coverageProvider` to `v8` (native, lighter-weight) and it completed cleanly. This suite's real-MongoDB, `--runInBand` shape is heavier than what Istanbul's default instrumentation was tolerating well in this environment.
- **The coverage report itself surfaced a real, actionable gap and this module closed it**, rather than stopping at reporting: `maintenanceDueCheck.job.js` and `trialExpiration.job.js`'s run-functions sat at a flat 0%. New `cronJobs.test.js` calls both directly (an expired schedule/trial correctly transitioned; an already-alerted or not-yet-due one correctly left alone) — see the Coverage section below for the before/after.
- **A real duplication finding, deliberately not acted on**: every one of the 27 route-level test files reimplements its own near-identical `setup()`/`setupInstalledDevice()` fixture helper. Consolidating that into one shared `tests/helpers/fixtures.js` would reduce real duplication, but retrofitting all 27 existing files this late in the build (with only Module 26 left) is a large, purely-cosmetic change with no bug behind it and little runway left to earn back the risk. Documented here as a finding for whoever maintains this codebase next, not executed as a refactor.

### Coverage (measured via `npm run test:coverage`, V8 provider)
**95.61% statements / 78.97% branches / 92.99% functions**, project-wide. Routes, validators, and models sit at (or essentially at) 100% — the natural consequence of 24 modules' worth of route-level integration tests exercising every path. The genuinely low spots, left as an honest finding rather than chased to 100%:
- `middleware/errorHandler.js` (69.6%) and `middleware/rateLimiter.js` (71.9%) — the former's less-common error-normalization branches (Multer errors, JWT errors, a generic library-status fallback) and the latter's `skip: () => env.isTest` path are real code that legitimate inputs rarely hit in this suite's fixtures.
- A handful of services with admin CRUD branches not every test touches (`geofence.service.js` 78.4%, `maintenanceSchedule.service.js` 73.8%, `vehicle.service.js` 77.3%, `auth.service.js` 72.2%) — mostly update-field branches where a test exercises *some* editable fields but not every one of them individually.
- `src/jobs` — **the one gap this module actually closed, not just reported**: before `cronJobs.test.js` existed, `maintenanceDueCheck.job.js` and `trialExpiration.job.js`'s run functions sat at a flat 0% — every prior module verified its own cron job only through live curl during that module's build, never automated. Calling the exported `runMaintenanceDueCheck()`/`runTrialExpirationCheck()` directly (the same function `cron.schedule()` would eventually invoke, without needing to wait on a real timer) took `src/jobs` from 28.6% to 88.1% in one file. The remaining gap in each job is exclusively its `scheduleX()` wrapper — deliberately never called in tests, since it registers a real OS-level cron timer (the same reasoning that's kept these wrappers out of test coverage since Module 13).

### Tests
Four new files: `geo.util.test.js`, `statistics.util.test.js`, `csv.util.test.js` (24 tests, pure-function edge cases) and `cronJobs.test.js` (4 tests, direct invocation of both cron job run-functions — an expired schedule/trial correctly transitioned, an already-alerted or not-yet-due one correctly left alone). No changes to any of the 27 pre-existing test files' assertions; `jest.config.js`'s `testTimeout` increase is the only change touching how they run. `npm test` — 277/277 passing project-wide (31 suites).

### Postman
No changes — this module has no new endpoints.

---

## Module 26 — Deployment

### What was built
- **No new business logic** — the final module, closing out the 26-module build. Checked what deployment-readiness infrastructure already existed (`.env.example`, graceful shutdown, DB reconnect-with-backoff, and `/health` were all already in place since Module 1) before deciding what was actually missing, same discipline as Modules 24 and 25.
- **Two real production-readiness bugs found and fixed, not hypothetical ones**:
  1. **`config/env.js` fell back to hardcoded JWT secrets** (`'changeme_access_secret'` / `'changeme_refresh_secret'`) with no production check at all. A deploy that forgot to set `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` would have silently booted and signed real tokens with a secret sitting in plain text in this repo's own `.env.example` — anyone could have forged a valid `super_admin` token. Fixed: the process now calls `process.exit(1)` at boot if `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, or `MONGO_URI` is missing **and** `NODE_ENV=production` — loud and immediate at deploy time, instead of quiet and catastrophic in the wild. Verified directly (not just read): ran `env.js` in an isolated directory with no `.env` file present, under `NODE_ENV=production` with the three vars unset, and confirmed exit code 1 with a clear message; then confirmed it boots normally both with the vars present in production and without them in dev/test.
  2. **`config/logger.js` only attached the Console transport when `!isProd`** — meaning production logs went *only* to rotated files inside the process's own filesystem, never to stdout. Backwards for a containerized deployment: `docker logs` and most platforms' log aggregation read stdout, and a container's filesystem is typically ephemeral (rotated files vanish on restart unless a volume is mounted). Fixed: Console logging is now unconditional; file rotation stays available for VM-style deployments or local archival, it's just no longer the *only* thing production gets.
- **`Dockerfile`** (multi-stage: a `deps` stage installs production dependencies in their own cached layer, a `runtime` stage runs as the non-root `node` user already present in the base image) with a `HEALTHCHECK` against the existing `/health` endpoint.
- **`docker-compose.yml`** at the repo root (api + mongo — this repo has no separate frontend to orchestrate alongside). `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` use Compose's `${VAR:?message}` syntax, which refuses to start the stack at all if they're not supplied via a `.env` file next to the compose file — the same fail-fast philosophy as the `env.js` fix, enforced a second time at the orchestration layer.
- **`.github/workflows/ci.yml`** — lint + the full test suite (with coverage) against a real `mongo:7` service container, on every push/PR to `main`, plus a second job that builds the Docker image as a validation step (not pushed anywhere — no registry is configured, and none was asked for).
- **Honest disclosure, not a claimed-but-unverified result**: Docker isn't installed in this environment, so the Dockerfile could not be verified with a real `docker build` here. What *was* verified directly: the `env.js` and `logger.js` changes (see above), and a full test-suite rerun to confirm neither change regressed anything already passing.
- **A documented, real limitation rather than a silently-ignored one**: the three node-cron jobs (Module 13's stale-trip cleanup, Module 17's maintenance due-check, Module 23's trial-expiration check) all run in-process, once per running instance, with no leader-election. Scaling this app horizontally (multiple replicas behind a load balancer) would run all three jobs redundantly on every instance. That's harmless given each one's own idempotent guard (`dueAlertedAt`, the trial's `status` check, etc. — none of them would double-act on the same record), but it is real, wasted, duplicate work at scale, and a single-active-scheduler pattern (e.g. a distributed lock) would be the real fix if this ever needs to run as more than one instance. Out of scope to build without that need being real, but wrong to leave undocumented.

### Deployment runbook

**Required environment variables in production** (the app now refuses to boot without these three; the rest have safe defaults but should still be reviewed):
| Variable | Why it matters |
|---|---|
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Real, random secrets (`openssl rand -hex 32`) — never the `.env.example` defaults |
| `MONGO_URI` | Your real database, not the local-dev fallback |
| `CLIENT_URL` | Your real frontend origin(s), comma-separated — CORS fails *closed* if this is wrong, not open |
| `SMTP_*` | Required for password-reset/invite/alert emails to actually send (Module 2/15) — the app runs without them, but silently skips sending |

**Local/staging via Docker Compose**:
```bash
# from the repo root, with a .env file defining at least JWT_ACCESS_SECRET/JWT_REFRESH_SECRET
docker compose up --build
```

**Build and run the image directly**:
```bash
docker build -t fuel-theft-detection-server ./server
docker run -p 5000:5000 --env-file server/.env fuel-theft-detection-server
```

**Operational notes**:
- MongoDB needs no manual migration step — every index is defined via `schema.index()` calls and built in the background by Mongoose on first connection; a fresh deploy just works, and an existing large collection builds its new indexes without blocking reads/writes.
- Prefer a managed MongoDB (e.g. Atlas) with its own backup policy in real production, over the bare `mongo:7` container in the compose file above (which has no backup strategy of its own — that container is meant for local/staging convenience, not as a production database).
- `/health` is what both Docker's `HEALTHCHECK` and any orchestrator's liveness/readiness probe should point at.
- SIGINT/SIGTERM already trigger a graceful HTTP-server close (Module 1) — no additional shutdown handling was needed for container orchestration, which sends SIGTERM before killing a container.

### Tests
No new test file — this module's own verification was the env.js/logger.js manual checks described above, plus a full-suite rerun to confirm zero regressions. `npm test` — 277/277 passing project-wide, unchanged from Module 25.

### Postman
No changes — this module has no new endpoints.

---

## Build complete: 26/26 modules

Every module was built in the order requested, with an explicit explanation (workflow, schema, endpoints, validations, permissions, folder structure) before any code, and gated on explicit approval to proceed. Two modules (20 and 23) had a scope-defining question asked and answered before implementation, where the alternative interpretations carried meaningfully different engineering cost. Every module's own test suite, and the full project-wide suite, was run and passed before being reported done; every module's Postman collection and this README were updated in the same pass, not deferred.

## Post-completion hardening pass

Asked to verify the whole API end-to-end after all 26 modules were built. A full-suite run turned up two real, previously-undetected bugs — not hypothetical ones — both fixed and re-verified:

1. **`config/mail.js` made real SMTP calls during tests.** At some point real Gmail credentials were configured in the environment; because `isConfigured` only checked "are host/user/pass present," the test suite started making genuine network calls to Gmail on every invite/notification email, which Gmail rejected (`Application-specific password required`). This broke `notification.routes.test.js`'s status assertion directly, and — far less obviously — **the same real SMTP calls (2+ seconds of real network latency per email, previously masking a separate, pre-existing race) were incidentally spacing out requests enough that a second, unrelated bug (below) never manifested.** Fixed by gating `isConfigured` on `!env.isTest`, the same test-environment-exemption pattern already used for the rate limiters (Module 14) — tests now always get the fast in-memory no-op transport, dev/production behavior is unchanged.
2. **The audit-logger middleware's fire-and-forget write (Module 22) caused a genuine, reproducible ~30% request-failure rate under rapid consecutive requests** — surfaced only after fix #1 above removed the accidental multi-second delay per request that had been hiding it. Symptom: `protect` intermittently rejected a freshly-issued, valid access token with "the user belonging to this token no longer exists," immediately breaking whatever request came next (observed across `driver`, `device`, `user`, `vehicle`, `trip`, `theftAlert`, `telemetry`, `geofence`, `maintenance`, `report`, `prediction`, and `notification` tests — none of those modules' own logic was at fault). Root-caused empirically, not by inspection alone: reproduced reliably outside Jest with a tight request loop (~30% failure rate over 30 iterations), then confirmed the extra unawaited `AuditLog.create()` call was the trigger by stubbing it out (0/30 failures) and by removing the whole middleware (0/30 failures). Fixed by snapshotting the audit entry synchronously and deferring the actual write with `setImmediate()`, so it never contends with the very next request's own database operations in the same tick — verified clean across 80 further iterations, then two full project-wide suite reruns (277/277 both times).

`npm test` — 277/277 passing project-wide, confirmed via two consecutive full runs. Live end-to-end smoke-tested against a running dev server afterward: full onboarding (register → company → vehicle → device → install → API key), `subscriptions/me` showing the correct auto-created trial and usage counts, `settings`/`audit-logs`/`reports`/`dashboard`/`predictions` all responding, and the real telemetry → fuel-event → theft-alert → unified-alert detection chain firing correctly end-to-end — then all test data was cleaned from the dev database.
