# Fuel Theft Detection & Fleet Tracking - Client

React frontend for the Smart Fuel Theft Detection & Fleet Tracking System, built module by module against the real backend in `../server`.

## Stack

React 18 - Vite - React Router 6 - Redux Toolkit - Axios - MUI v5 - Tailwind CSS - Recharts - React Hook Form - Socket.IO client - React Leaflet.

## Getting started

```bash
cd client
npm install
cp .env.example .env   # edit if your backend runs on a different host/port
npm run dev            # http://localhost:3000
```

The backend must be running separately (`cd ../server && npm run dev`, default `http://localhost:5000`). CORS on the backend is whitelisted to `CLIENT_URL` in `server/.env` - keep it pointed at `http://localhost:3000` in dev.

## Module 1 - Project Setup

What this module set up:

- **Build tooling**: Vite + `@vitejs/plugin-react`, `@` path alias to `src/` (configured in both `vite.config.js` and `jsconfig.json`).
- **Styling**: Tailwind CSS with `preflight` disabled and `darkMode: 'class'`, layered under MUI so both systems share one dark/light source of truth (`redux/slices/themeSlice.js` toggles the `dark` class on `<html>` and drives the MUI theme).
- **Theme**: `theme/` builds a light/dark MUI theme from a shared palette + typography scale.
- **State management**: Redux Toolkit store (`redux/store.js`) with only `themeSlice` so far; the auth slice lands in Module 2.
- **API layer**: `api/axiosClient.js` - a single axios instance, `withCredentials: true` (required because the backend's refresh token is an httpOnly cookie), baseURL from `VITE_API_BASE_URL`. Its response interceptor unwraps the backend's `{ success, statusCode, message, data, meta }` envelope and normalizes errors to `{ statusCode, message, errors }`, so every feature module's service file just does `const { data } = await axiosClient.get(...)`.
- **Cross-cutting components**: `ErrorBoundary`, `LoadingSpinner`, `SkeletonLoader` (`components/common/`) - reused by every later module rather than re-implemented.
- **Smoke test**: a temporary setup-check page (replaced in Module 2) pinged `GET /health` to prove axios/CORS/env wiring works.

## Module 2 - Authentication

What this module set up, verified end-to-end against the real running backend (register → refresh → `/me` → permissions → logout, plus the 409/401 error paths):

- **Auth service & slice**: `services/authService.js` wraps all 9 `/auth` endpoints + `/roles/me/permissions`. `redux/slices/authSlice.js` holds `user`, `accessToken`, `permissions`, `status`. `bootstrapSession` (dispatched once from `App.js`) attempts a silent refresh on every page load, since the access token is intentionally memory-only and never survives a reload.
- **Axios auth interceptors** (`api/authInterceptors.js`, injected once from `main.jsx`): a request interceptor attaches `Authorization: Bearer <token>` from the store; a response interceptor catches `401`s, refreshes once (queuing any other requests that 401 concurrently so they don't each trigger their own refresh), retries, and logs out on refresh failure. A second, proactive timer silently refreshes ~60s before the token's `exp` claim (decoded via `jwt-decode`) so a dashboard left open all day never hits a hard 401 - important for this app since live tracking/alert views are meant to stay open.
- **Cookie scope**: the backend's refresh cookie is path-scoped to `/api/v1/auth` (`server/src/constants/auth.js`) - it's never sent on any other API call, which is why `withCredentials: true` alone is sufficient and no manual token juggling is needed.
- **Pages**: Login, Register (self-service - always provisions a `company_admin` with no company yet, matching the backend's `/auth/register` contract exactly), Forgot Password, Reset Password (`/reset-password/:token`). Validation schemas (`components/auth/authSchemas.js`) mirror the backend's Joi rules exactly (password: min 8, needs a letter + a number).
- **Guards**: `ProtectedRoute` (session gate + optional `roles` prop for RBAC) and `PublicOnlyRoute` (keeps signed-in users off `/login` etc.), both aware of the bootstrap loading state.
- **Temporary placeholder**: rendered the real logged-in user, role, and resolved permission list, with a working logout button - replaced by the real dashboard shell in Module 3.

## Module 3 - Dashboard Layout

What this module set up, visually verified at desktop (1440px) and mobile (390px) viewports with dark mode toggled at each:

- **`layouts/DashboardLayout.jsx`**: the persistent shell every protected route renders inside via nested routing (`AppRouter.jsx`) - `Header` + `Sidebar` + a scrollable `<main>` wrapping `<Outlet/>`. Every feature module from Module 6 onward only ever adds a sibling `<Route>` here; the shell itself doesn't change again.
- **Responsive drawer behavior** (`redux/slices/layoutSlice.js` + `hooks/useResponsive.js`): under 900px the sidebar becomes a temporary overlay drawer (hamburger toggle, closes on backdrop tap or navigation); 900px and up it's a permanent drawer collapsible to a 72px icon-only rail (state persisted, same pattern as dark mode).
- **`layouts/components/Sidebar.jsx` and `Header.jsx`** are intentionally thin stubs: the drawer chrome, collapse-aware width, and header toolbar (sidebar toggle, dark/light toggle relocated here, avatar menu with a working logout) are real and final; the nav item list and header widgets are placeholders Module 4 and Module 5 extend in place.
- **Bug found and fixed during verification**: `authSlice`'s rejected thunks were passing the raw `AxiosError` (via `err.original`, meant only for the axios retry interceptor) into `rejectWithValue`, which Redux Toolkit flagged as non-serializable state. Fixed by stripping to `{ statusCode, message, errors }` before it reaches the store.

## Module 4 - Sidebar

What this module set up, visually verified end-to-end with request-level logging (register → click nav → hard reload on a deep link), all as a `company_admin` (the only role self-registration can produce):

- **`constants/navigation.js`**: the single source of truth for the sidebar - label, path, icon, and required permission per item, grouped into sections (Fleet, Operations, Safety, Insights, Administration). `AppRouter.jsx` generates one permission-gated `<Route>` per item from this same config, so the nav and the actual route guard can never drift apart.
- **Real RBAC filtering**: `Sidebar.jsx` filters every section/item through `useAuth().hasPermission`, against the resolved permission list from `/roles/me/permissions` - not a guess. A whole section hides itself if none of its items are visible to the current role.
- **`hasPermission` fix**: it was doing a naive `permissions.includes(x)` check, which would show an empty sidebar to `super_admin` (whose only permission is the wildcard `*`) and hide `:read`-gated items from roles that only hold the broader `:manage` grant. Now mirrors the backend's own resolution logic (`server/src/constants/rolePermissions.js`) exactly.
- **`ProtectedRoute`** gained a `permission` prop: the same check gating a nav item's visibility also blocks direct URL access to it, so hiding a link is never the only thing standing between a user and a page they can't use.
- **`ComingSoonPage`**: every nav item routes to a real page now; the ~15 that don't have real content yet (Modules 6-22) get this shared placeholder instead of a dead link or a redirect-to-home surprise.
- **Two real bugs found and fixed during verification** (both in `authSlice`, both about *when* the access token lands in the Redux store relative to the next authenticated call):
  1. `bootstrapSession`, `login`, and `registerAccount` all fetched permissions (and `bootstrapSession` also fetched `/auth/me`) *before* dispatching the newly-issued token into the store - the axios request interceptor had nothing to attach, so every login/register/reload cost a wasted extra 401-triggered refresh round trip. Fixed by dispatching the token immediately once it's known, via a shared `establishSession` helper so no thunk can forget it again.
  2. React 18 StrictMode double-invokes the mount effect that dispatches `bootstrapSession` in dev - two concurrent refresh calls racing the backend's token-rotation reuse-detection could have revoked every session for the user. Fixed with Redux Toolkit's `condition` option, skipping the second dispatch outright while the first is in flight.

## Module 5 - Header

What this module set up, verified end-to-end against the real running backend - including triggering an actual theft-detection alert via real telemetry (the same flow `server/tests/notification.routes.test.js` uses) and watching it arrive live in the browser:

- **Backend enhancement**: `server/src/repositories/notification.repository.js`'s `list()` never populated the `alert` reference, so `GET /notifications` only ever returned a bare alert *id* - useless for a notification UI. Added `.populate('alert', 'title message severity type vehicle status createdAt')` (the pagination helper already supported this option, just unused here). Confirmed safe: re-ran the backend test suite before and after, identical single pre-existing failure both times (an unrelated SMTP credentials issue in this sandbox), and no test asserts on the unpopulated shape.
- **`hooks/useSocket.js`**: a generic authenticated Socket.IO connection to one namespace, reconnecting whenever the access token rotates. Reused as-is by Module 11 (Live Tracking) for the `/gps` namespace.
- **`hooks/useNotifications.js`**: powers the bell - fetches recent `in_app`-channel notifications + unread count on mount (deliberately excludes the `email` channel, since the backend fans out each alert to both channels as separate records; including both would show every alert twice), then stays live via the real `/notifications` Socket.IO namespace's `notification:new` event, updating the badge and firing a severity-colored toast the instant a new alert fires - proven with a real fuel-theft telemetry trigger, not a mock.
- **`GlobalSearch`**: a real Ctrl/Cmd+K quick-navigation palette over the same permission-gated nav config the sidebar renders from, so it only ever suggests pages the signed-in user can actually open.
- **Full profile menu**: role chip, My Profile (`/profile`) and Settings (`/settings`, only shown if the user actually holds `setting:manage`) links, Log out.
- **Bug found and fixed during verification**: the toast provider was anchored top-right (`App.js`, set in Module 1) - the same corner as the header's search/notifications/avatar icons. A live alert toast visually and functionally blocked clicking any of them for its whole duration, confirmed by triggering a real alert end-to-end and watching Playwright's own click-retry log the exact element intercepting the click. Moved to bottom-right.

## Module 6 - User Management

The first real CRUD module - list/invite/edit/deactivate team members at `/users`, replacing its `ComingSoonPage`. Verified end-to-end against the real backend: registered an admin, created a real company via the already-working `POST /companies`, then drove the actual UI through invite → search → role change → deactivate → reactivate → self-edit.

- **Reusable foundations** (used by every remaining list-heavy module): `hooks/usePaginatedQuery.js` (generic list/page/search/filter state matching the backend's shared `{ data, meta: { page, limit, total, totalPages } }` contract), `components/common/DataTable.jsx` (thin MUI X DataGrid wrapper translating that contract to/from DataGrid's own 0-indexed pagination model), `components/common/ConfirmDialog.jsx` (generic destructive-action confirmation).
- **`UserFormDialog`**: one dialog, three modes mirroring the backend's exact authorization rules (`server/src/services/user.service.js`) - `invite` (name/email/role, restricted to `fleet_manager`/`driver`/`viewer` - company_admin/super_admin are never created here), `edit-admin` (also role/active-status, requires `user:manage`), `edit-self` (name/phone only, even for your own company_admin row).
- **Known real constraint, not a bug**: inviting a user requires the admin's company to already exist (`resolveCompanyId` in the backend), and Company Management is Module 7. A fresh admin sees an honest in-app notice about this instead of a broken invite attempt.
- **Serious bug found and fixed - cross-tenant data leak**: `GET /users` scoped its list to `{ company: requester.company }`, but a `company_admin` who hasn't set up a company yet has `company: null` - and *every* such admin across *every* signup shares that same `null`, so they could all see each other's names and emails. Found by noticing a fresh test account's user list contained accounts from unrelated earlier test runs; confirmed via a direct API check, fixed in `server/src/services/user.service.js` (falls back to `{ _id: requester.id }` - only yourself - when there's no real company to scope by yet), verified against the full `user.routes.test.js` suite (15/15 pass) plus a live curl re-check. (Also had to restart the backend, which turned out to be running as a plain `node` process rather than `nodemon` - it wasn't picking up the fix until restarted.)
- **Frontend bug found and fixed**: `UsersListPage` compared `currentUser.id` to identify a user's own row (self-edit, hide own deactivate option) - but the backend's user objects only ever carry `_id`, never an `id` field. Every "is this me" check was silently always false. Fixed all 5 occurrences; caught because the self-row's action menu came up completely empty during verification instead of showing the expected Edit-only option.

## Module 7 - Company Management

Resolves the exact blocker Module 6 flagged. Verified end-to-end in one continuous flow: registered a fresh admin through the real UI, saw the "Set up your company" form, submitted it, watched the Trial/Active chips and the profile view appear with no reload, confirmed the Module 6 "no company yet" banner disappeared instantly, then actually invited a teammate (previously blocked), edited the company, and reloaded to confirm the edit persisted.

- **One page, two real states** driven by `currentUser.company`, not a list - a company_admin only ever has one company. `CompanyForm` is shared between create and edit modes; `isActive`/`subscriptionPlan` are shown as read-only chips since the backend (`server/src/services/company.service.js`) strips them from a company_admin's edits regardless of what's submitted.
- **Instant cross-module update**: a small `updateCurrentUser` reducer added to `authSlice` merges the new `company` id into the Redux user object the moment `POST /companies` succeeds - no refetch, no reload, and Module 6's banner/invite-gating reacts immediately since it reads from the same `currentUser.company` field.
- Confirmed the full chain no dummy data could fake: create company → real trial subscription auto-starts server-side → invite a teammate that Module 6 previously blocked → edit the company → reload → edit persisted.

## Module 8 - Driver Management

Manages driver *profiles* (license, status, emergency contact) at `/drivers` - distinct from Users, which only handles login/role. Verified end-to-end: empty state → attempted "Add driver" with zero eligible accounts (correct honest empty state) → invited a `driver`-role user via Module 6 → the same profile creation now succeeds → search → edit → terminate → reactivate, all against the real backend.

- **Cross-module relationship, not a dependency workaround**: a driver profile always wraps an existing `driver`-role user (`server/src/services/driver.service.js` requires `userId` and rejects non-driver roles). There's no backend endpoint for "users eligible for a profile", so `DriverFormDialog` computes it client-side: fetch `GET /users?role=driver` and `GET /drivers`, subtract the ones already claimed. Shows the same honest "invite one first" empty state pattern as Modules 6/7 when none exist yet.
- **New shared infrastructure**: first module needing date inputs, so `@mui/x-date-pickers`' `LocalizationProvider` (with `AdapterDateFnsV3`, matching this project's date-fns v3) is now wired once at the app root in `App.js` - Trips, Maintenance, and Reports will all reuse it rather than each adding their own.
- **License expiry awareness**: the list highlights expired (red) and expiring-within-30-days (amber) licenses with a warning chip - real date-fns comparison against each row's actual `licenseExpiry`, not a static label.
- **Two real bugs found and fixed during verification**:
  1. The `DatePicker` fields never had a `name` attribute wired through to their underlying `<input>` (missing from `slotProps.textField`) - harmless-looking, but a real accessibility/autofill gap, not just a test-script inconvenience. Added `name` to both `licenseExpiry` and `dateOfBirth`.
  2. Editing a driver threw a React warning: the API returns `licenseExpiry`/`dateOfBirth` as ISO strings, but `DatePicker` requires actual `Date` objects. The edit form's `reset()` call now converts both fields explicitly.

## Module 9 - Vehicle Management

Fleet inventory CRUD at `/vehicles` - registration, VIN, specs, fuel type, insurance/registration expiry - plus a real many-to-one relationship with Drivers via dedicated assign/unassign endpoints (a different kind of relationship than Module 8's user→driver wrapping). Verified end-to-end: empty state → create (VIN validated against the same 17-char pattern the backend enforces) → search → assign a real driver → unassign → edit → retire → reactivate.

- **Backend fix**: `vehicle.repository.js`'s `list()` never populated `assignedDriver`, so the table could only ever show a raw id or "Unassigned" - same gap as Module 5's notifications. Added a populate scoped to `list()` only; deliberately left `findById`/`updateById` unpopulated because `vehicle.routes.test.js` asserts `vehicle.assignedDriver` equals a bare driver-id string after `assign-driver`/`unassign-driver` (both go through `updateById`). Verified: all 13 vehicle tests still pass, then confirmed visually - the table now shows the real driver's name.
- **Assign/unassign flow**: `AssignDriverDialog` lists drivers with no current vehicle (client-side filter on `!driver.assignedVehicle`, same eligible-list pattern as Module 8) - the backend is still the source of truth for the constraint (rejects with 409 if a driver or vehicle is already claimed).
- **Applied Module 8's lessons proactively**: `DatePicker` fields got their `name` attribute and ISO-string-to-`Date` conversion from the start this time, rather than being found as bugs during verification.
- **Same insurance/registration expiry warning treatment** as Module 8's license expiry - expired (red) and within-30-days (amber) chips, real date comparisons per row.

## Module 10 - Device Management

IoT device inventory at `/devices` - register GPS trackers/fuel sensors/OBD dongles, install/uninstall onto vehicles (many-to-one, same as Module 9), and generate the API keys real telemetry ingestion needs (the exact flow this session's own verification scripts have used via curl since Module 5, now a first-class UI feature). Verified end-to-end including a real copy-to-clipboard check (64-char key, clipboard content compared byte-for-byte against the displayed value).

- **Backend fix**: same pattern as Module 9 - `device.repository.js`'s `list()` never populated `vehicle`. Added a populate scoped to `list()` only (`findById`/`updateById` stay raw - `device.routes.test.js` asserts `device.vehicle` as a bare id string after install/uninstall). All 16 device tests still pass; also confirmed a vehicle can hold multiple devices simultaneously, so the install picker doesn't filter vehicles at all (unlike Driver assignment's 1:1 constraint).
- **Show-once API key**: `ApiKeyDialog` is the only place the raw key is ever visible - the backend stores only its hash. Includes a clear "won't be shown again" warning and copy-to-clipboard, verified working.
- **Significant cross-cutting bug found and fixed - four modules affected**: editing a device without touching the "Device type" dropdown silently failed to save at all (button click produced no network request). Root cause: React Hook Form's plain `register()` doesn't reliably restore a MUI `Select`'s value via `reset()` once that Select has already been mounted and interacted with once - confirmed by inspecting the actual submitted payload, which showed `deviceType` missing entirely, failing the schema's `required()` check before any request fired. Because `UsersListPage`, `DriversListPage`, `VehiclesListPage`, and `DevicesListPage` all reuse the same always-mounted-dialog pattern, **every Select field in all four edit forms had this same latent bug** (`role`, driver `status`, vehicle `fuelType`/`status`, device `deviceType`/`status`) - invisible until now because every prior verification pass happened to change the very field it was testing. Fixed by switching every affected Select to `Controller`-based binding instead of `register()`, then re-verified: opened each affected form, left the dropdown untouched, changed only an unrelated field, and confirmed via the actual network payload that the original value survived and the save succeeded.

## Module 11 - Live Tracking

Real-time fleet map at `/live-tracking` - the first module to consume the `/gps` Socket.IO namespace and the generic `useSocket` hook built in Module 5, plus React Leaflet for the map itself. Verified end-to-end with a live socket push: registered a vehicle + device with no telemetry yet (map empty, list correctly shows "No signal"), then sent a real GPS reading via curl with no UI interaction at all - the marker appeared and the list flipped to "Live" within ~1.5s, purely from the socket event.

- **Full roster, not just reporting vehicles**: `useFleetLocations` merges Module 9's complete vehicle list with `GET /gps/fleet` (which only returns vehicles that have reported). A vehicle with no GPS data still shows in the side list as "No signal" - real, actionable fleet information, not silently hidden - while only vehicles with actual coordinates get a map marker.
- **Live updates via the real socket contract**: `vehicle:location` events (company-room-scoped server-side) patch the matching vehicle's entry in place; markers are colored by data recency (green "Live" within 15 minutes, grey "Stale" otherwise) rather than vehicle operational status, since recency is what actually matters for a tracking view.
- **Real breadcrumb trails**: a marker's popup can draw its last 2 hours of movement using the real `GET /gps/vehicles/:id/history` endpoint (verified: sent two telemetry points, opened the popup, drew the polyline).
- **Vite + Leaflet default marker icons**: applied the standard, documented workaround (Leaflet's default icon URLs don't resolve correctly through Vite's asset pipeline) proactively rather than discovering it as a bug.
- **Verification note**: an early screenshot showed grey map tiles instead of real imagery. Confirmed via an isolated test (and a longer-wait retest of the actual page) that this was purely my own screenshot timing outrunning the first cold tile fetch, not an application defect - tiles load and render correctly given a normal amount of time, exactly as a real user's browser would experience it.

## Module 12 - Fuel Monitoring

Per-vehicle fuel dashboard at `/fuel-monitoring` - the first module to chart real telemetry with Recharts. All 4 backend endpoints (`/fuel/vehicles/:id/current|history|events|consumption`) are vehicle-scoped with no fleet-wide list, so the page leads with a vehicle selector (reusing Module 9's vehicle list) and a range selector (24h/7d/30d), then composes: a current-level hero stat + severity meter, a fuel-level history chart with refuel/drop events overlaid, an events table, and a consumption summary card.

- **Real end-to-end verification, not mocked data**: registered a company + vehicle + device via the live API, generated a device API key, and posted a real telemetry batch spanning 6 days with deliberate large fuel swings via curl-equivalent requests - confirmed the backend's own threshold-based event detection (Module 11's `fuelEvent.service.js`, default 5% change) fired multiple real `FuelEvent` records, which then rendered correctly as colored dots on the chart and rows in the table, with the consumption summary computing real consumed-liters/distance/efficiency figures from that same data.
- **Chart built to the project's data-viz procedure**: single 2px line for the level series (no legend box needed for one series), refuel/drop events as ≥8px dots with a 2px surface-color ring so they stay legible where they sit on the line, hairline recessive gridlines, a custom tooltip showing the exact reading plus the event type/magnitude when hovering an event point, and a small status-color key ("Refuel"/"Drop") since those dots carry state, not series identity.
- **Meter fill carries severity**: the current-level number and bar both switch between success/warning/error color by real fuel-level thresholds (≥50% / 20-49% / <20%) - the same status semantics used everywhere else in the app (Alerts, vehicle status), not a separate chart-only palette.
- **Null-safe consumption fields**: `distanceKm`/`litersPer100Km` come back `null` from the backend when a vehicle has no odometer data for the range - rendered as "—" rather than a misleading `0`.
- **Dark mode verified on this page specifically**: chart gridlines, axis text, tooltip, and event-marker rings all re-theme correctly with no unstyled flash, screenshotted in both modes.

## Module 13 - Trips

Trip history at `/trips` - a read-only list (vehicle/driver/status filters, same `DataTable` + `usePaginatedQuery` shape as every other list module) plus a detail dialog with a real route map: start (green) and end (red) markers, and the actual GPS path for the trip's time window drawn via the same `gpsService.getHistory` endpoint Live Tracking's "show trail" feature already uses.

- **Found and fixed a real concurrency bug in batch telemetry ingestion, via end-to-end verification, not an existing test**: `telemetry.service.js` processed every reading in a batch through `Promise.all(records.map(async record => {...}))` - fine for fuel-event detection (each check only reads already-committed rows) but wrong for trip detection, which needs to see the *previous reading's own effect* (did it start/update the in-progress trip?) before deciding what the next reading does. Concurrent processing raced that read against sibling writes, so a single realistic multi-reading batch (a device catching up after being offline - exactly what the ingest endpoint's array support exists for) fragmented one real trip into as many spurious trips as there were readings. The existing test suite never caught this because it only ever posts one reading per request. Fixed by processing a batch's readings sequentially, in order; re-verified with a fabricated 6-reading batch and got the correct 2 trips (1 completed, 1 in-progress) instead of 5.
- **Backend populate scoped to `list()` only, same precedent as Modules 5/9/10**: `trip.repository.js` returned raw `vehicle`/`driver` ObjectIds with no populate at all; added a populate scoped strictly to `list()` (`findById`/`findInProgress`/`updateById` stay untouched, since `trip.service.js`'s driver-access check does a raw `.toString()` comparison that a populated document would silently break).
- **Own bug caught before it shipped**: `TripRouteMap.jsx` first requested `limit: 200` for the route's GPS history, exceeding the backend's validated max of 100 - caught immediately via a real 400 response during verification, not left for the user to find.
- **Full backend suite re-run after both fixes**: 30/31 suites, 276/277 tests pass - the one failure is the pre-existing SMTP test (no app password configured in this environment), unchanged from every prior module's baseline.
- Extracted the Leaflet default-marker-icon Vite workaround (previously duplicated inline in `FleetMap.jsx`) into a shared `utils/leafletIconFix.js`, since this module needed the same fix for its own map.

## Module 14 - Alerts

Unified alert inbox at `/alerts` - aggregates every alert-producing module (today: fuel theft; the backend already has geofence and maintenance wired to the same `Alert` model as those modules ship). List page with type/severity/status/vehicle filters and a "Mark all as read" bulk action, plus a detail dialog that renders a theft-specific investigation panel (drop %/L, distance travelled, stationary flag, detection window) with acknowledge/resolve/false-positive actions when the alert's source is a theft alert.

- **Deliberately did not add a backend populate this time**: every prior list module got a scoped `.populate()` on vehicle/driver fields, but `tests/alert.routes.test.js:131` asserts `res.body.data[0].vehicle` equals the raw vehicle-id string - populating would have broken a real, existing test. Resolved vehicle display names client-side instead (the same eligible-entity lookup-map pattern from Modules 8/9), so the backend needed no change at all for this module.
- **Two independent status lifecycles, verified separately**: the generic `Alert` (unread/read/dismissed - "has the team seen this") and the underlying `TheftAlert` (open/acknowledged/resolved/false_positive - the actual investigation) are separate fields on separate records; verified both change independently by resolving a theft alert and confirming the parent Alert's inbox status was untouched.
- **UX fix found via my own end-to-end testing**: the detail dialog first closed itself after every status change (acknowledge, resolve, mark read, dismiss), which would force re-opening the same row for a routine acknowledge-then-resolve investigation. Changed it to re-fetch the alert in place and stay open instead - verified by acknowledging and then immediately resolving the same alert without a single re-click.
- Real end-to-end verification: triggered an actual theft alert via the same stationary + large fuel-drop telemetry sequence the backend's own test suite uses, then drove the full read/acknowledge/resolve/dismiss/mark-all-read flow against it.

## Module 15 - Geofence

Geofence zone management at `/geofences` - circle or polygon zones, scoped to all vehicles or a specific subset, with an enter/exit/both alert trigger and a per-zone crossing-history view. `GeofenceMapPicker` is the first click-to-draw map in the app: circle mode places a center point (radius is a plain numeric field, rendered live as a Leaflet `Circle`), polygon mode appends a vertex per click with undo/clear controls.

- **Real backend proof of Module 14's extensibility, confirmed end-to-end, not just read from code**: created a real circle zone by actually clicking the map in a live browser, read its true center back via the API (rather than trying to predict exact click coordinates through Leaflet's projection math), sent real telemetry inside then outside that circle, and confirmed both a real `enter`+`exit` crossing pair *and* a `geofence`-type entry in Module 14's Alerts inbox - the exact cross-module wiring `alert.service.js`'s `geofence:event` listener was built for.
- **Second real bug found via end-to-end testing, not a hypothetical**: `GeofenceEventsDialog` was always mounted with `geofence={eventsState.target}` starting `null`, and `usePaginatedQuery`'s fetch is memoized on its `params` dependency only - so the hook's very first fetch (bound to a `null` geofence) got permanently stuck, and clicking a real row later never re-fetched, silently showing "No rows" for a zone that had two real crossing events. Fixed by mounting the dialog only once a target exists, keyed on the geofence's own id so switching between two different zones' histories also forces a fresh fetch rather than reusing the first zone's stale one.
- **Scoped populate, verified against the existing suite first, same discipline as every prior module**: added a `vehicle` populate to `geofenceEvent.repository.js`'s `list()` only (a zone can cover many vehicles, so the crossing-history table needs to show which one) - checked `tests/geofence.routes.test.js` first for any raw-id assertion on that endpoint (none), then confirmed all 11 tests still pass afterward.
- Left `geofence.repository.js` itself untouched (no populate on the zone's own `vehicles` array) - the create/edit form's vehicle multi-select and the list page both resolve names from an already-fetched vehicle list client-side, the same lookup pattern used for Alerts' vehicle column.

## Module 16 - Maintenance

Recurring maintenance schedules and completed-service history at `/maintenance` - a single page with Schedules and Service Records tabs, plus a "Due for maintenance" banner sourced from the same `dueAlertedAt` flag the real backend detector sets (odometer-triggered on telemetry ingest, or the daily cron for date-based schedules) - this page never recomputes due-state itself, only reflects what the detector already decided, per that service's own design note.

- **Third real proof of Module 14's alert extensibility, verified end-to-end**: created a real km-based schedule (1000 km interval, seeded from a 9000 km baseline) via the UI, sent a real odometer telemetry reading past the computed 10,000 km threshold, and confirmed both the due banner and a `maintenance`-type entry in the Alerts inbox appeared from the actual detector - not a mocked due-state.
- **Closed the full cycle, not just the alert**: logged a completed service against the linked schedule and confirmed via the API that `dueAlertedAt` cleared and `nextDueOdometer` recomputed to 11,005 km (10,005 + 1000) - the schedule is ready to alert again next cycle, exactly as `maintenanceRecord.service.js`'s `applyToLinkedSchedule` is supposed to do.
- **Cross-field validation matched to the backend's Joi rules**: `createScheduleSchema` mirrors the backend's `.or('intervalKm', 'intervalDays')` (at least one interval) and `.and('lastServiceOdometer', 'lastServiceDate')` (baseline fields required together) using yup's `createError({ path })` so each rule surfaces as a real field-level error rather than a silent object-level failure.
- **Same populate discipline as every module since Alerts**: added scoped `vehicle` populates to `maintenanceSchedule.repository.js`'s `list()`/`listDue()` and `maintenanceRecord.repository.js`'s `list()` - checked the test suite first (no raw-id assertions on those endpoints), left `findById`/`updateById` alone since `maintenanceRecord.service.js` compares `schedule.vehicle`/`schedule.company` as raw ids.
- Vehicle is create-only on a schedule (the backend's editable-field list for schedules is just type/intervals/notes) - the edit dialog hides the vehicle field entirely rather than showing a disabled one, since it can never actually change.

## Module 17 - Reports

Fleet-wide reporting at `/reports` across trips, fuel, theft, maintenance, and the unified alert inbox, plus a fleet summary - a report-type selector switches between six views, each with stat tiles, category breakdown bars (severity/status/type), and a per-vehicle table, backed directly by the backend's six aggregation-pipeline endpoints (no repository layer there by design - see `report.service.js`'s own note). CSV export works for whichever report/filter combination is currently on screen.

- **Infra fix made before any report code, not after**: the shared `axiosClient` response interceptor unconditionally unwrapped `response.data.data`, assuming every response is the JSON envelope - true for the whole app until this module's CSV export, which gets a raw `text/csv` body. Added a `responseType === 'blob'` branch so the interceptor passes blob responses through untouched; every other request in the app is unaffected.
- **Two real bugs caught by actually switching between report types and looking, not just wiring endpoints**:
  1. A render race: `reportType` updates (and picks the new view component) one render before its data fetch resolves, so the old report's shape got passed into the new view for one frame - crashed immediately switching to Trips (`Cannot read properties of undefined (reading 'tripCount')`) since Fleet Summary's shape has no `.summary` key. Fixed by tracking which type the held `report` actually belongs to and gating the view on that matching the current selection.
  2. `CategoryBreakdownBars`' bars were entirely invisible - two of them side-by-side in a row `Stack` each collapsed to their own content width (no `flex` on the component's root), so the internal `flex: 1` bar fill had ~0px of its own flex container to fill. Fixed by giving the component's root a `flex: 1` so it actually shares the row's width.
- **Verified with a single realistic telemetry sequence feeding all six reports at once**: one moving-then-stationary vehicle with a large fuel drop produced a real trip, a real fuel-drop event, a real theft alert, and (via a separately created maintenance schedule) a real due-maintenance alert - checked that trips/fuel/theft/alerts/fleet-summary all picked up consistent, cross-matching numbers from that one scenario, and that CSV export downloads real content for whichever view is active.

## Module 18 - Dashboard Analytics

Replaced Module 3's placeholder "Welcome back" card with the real home dashboard - a live KPI snapshot, a multi-day activity trend, and a live per-vehicle status grid, backed by the three real `/dashboard/*` endpoints (`overview`, `trends`, `vehicles`).

- **Small multiples instead of one combined chart, by the project's own rule**: trips/day, distance, fuel consumed, and alerts/day have completely different scales - a dual-axis chart (the one thing the data-viz procedure never allows) would have been the obvious-but-wrong shortcut. Built as four single-series `MiniTrendChart`s in a responsive grid instead, sharing the same 2px-line/hairline-gridline spec as Module 12's fuel chart, each needing no legend since it's one series.
- **Promoted `StatTile` to `components/common/`** now that both Reports and the Dashboard use the identical KPI-tile contract, rather than importing across feature folders or duplicating it - same "shared utility" instinct as extracting the Leaflet icon fix in Module 13.
- **Verified against a real "no company yet" edge case, not just the happy path**: screenshotted the dashboard immediately after registering a brand-new account (before creating a company) and confirmed the real backend error - "You must create your company before viewing the dashboard" - surfaces cleanly through the same Alert-on-fetch-failure pattern every other module already uses, rather than crashing.
- **Full real-data verification**: one telemetry sequence (moving → stationary with a large fuel drop, plus a separately created maintenance schedule) produced a real trip, theft alert, and maintenance-due alert; confirmed the KPI tiles, all four trend charts, and the fleet status grid (fuel %, Due chip, Offline connectivity chip, "20 minutes ago" last-reading) all reflect that same real data consistently.
- No backend changes this module - `dashboard.service.js` already had no repository layer (one-off aggregations, same reasoning as Reports) and needed nothing added.

## Module 19 - Settings

Company-level detection thresholds and timezone at `/settings` - fuel-event %, theft high-severity drop %, theft stationary distance/speed, and timezone, all of which were fixed constants quietly powering Modules 11/12/18 via `settingsService.getEffectiveSettings` until now. A single form, no dialogs - `PATCH /settings` upserts.

- **Verified the setting actually changes real detection behavior, not just that it saves**: sent a 3% fuel drop at the default 5% threshold (correctly produced zero `FuelEvent`s), lowered the threshold to 2% through the real UI, sent another 3% drop, and confirmed a real `FuelEvent` now exists - the same proof style the backend's own "Fuel-event threshold wiring" test uses, just driven through the actual form instead of a direct API call.
- **Found and fixed a real bug in the timezone dropdown**: populated the select via `Intl.supportedValuesOf('timeZone')` - the same mechanism the backend's `isValidTimezone` validates against - but that API's canonical IANA list does not include the bare string `'UTC'` (it's accepted by `Intl.DateTimeFormat` as an alias but never advertised by `supportedValuesOf`). Every company starts with `timezone: 'UTC'` as its default, so the select had no matching option and rendered blank for exactly the account state every new signup is in. Fixed by prepending `'UTC'` to the options list explicitly.
- Confirmed the saved value survives a full page reload (fetched fresh from `GET /settings`, not just held in local form state).
- No backend changes - `settings.service.js`/`settings.routes.js` were already complete.

## Module 20 - Profile

The authenticated user's own profile at `/profile` - finally wires up the header account menu's "My Profile" link that's been a `ComingSoonPage` placeholder since Module 5. Name/phone edit, change password, and a "Log out everywhere" session action.

- **Almost entirely assembled from plumbing earlier modules already built ahead of time**: `authService.changePassword`/`logoutAll`, the `changePasswordSchema`, and the `updateCurrentUser` Redux action (first used by Module 7's CompanyPage) all already existed - this module is mostly composition, not new infrastructure.
- **Respected a real backend behavior that's easy to miss**: both `PATCH /auth/change-password` and `POST /auth/logout-all` clear the refresh cookie for *this* session too, not just other devices (confirmed by reading `auth.controller.js` - both call `clearRefreshTokenCookie(res)` on the current response). Both flows fully log out client-side (reusing the existing `logout()` thunk, which already tolerates an already-invalidated session) and redirect to `/login`, rather than just showing a toast and leaving a now-invalid session in place.
- **Verified the password change with real credentials, not just a success toast**: changed the password through the actual form, confirmed the forced redirect to `/login`, then logged in with the *new* password (200) and confirmed the *old* password is genuinely rejected (401) - proving the change took effect server-side, not just that the request didn't error.
- Verified name/phone edits persist across a full page reload (re-fetched from the server, not just held in local state) - self-editing is restricted server-side to name/phone only (`SELF_EDITABLE_FIELDS` in `user.service.js`), so the form never exposes role or active-status controls.

## Module 21 - Notifications

The full notification history at `/notifications` - the "View all notifications" destination the header bell's live preview (Module 5) already linked to. Paginated, filterable by channel (in-app/email), delivery status, and read state; clicking an unread in-app row marks it read; "Mark all as read" clears everything.

- **Found and fixed a real cross-component sync bug**: the header bell (`useNotifications`) and this page each hold their own independent local read/unread state with no shared store - marking a notification read on this page updated the row correctly but left the header's unread badge stuck at its old count, caught by literally watching the badge not move after a real click. Fixed with a small `notificationSync.js` util (`notifyNotificationsChanged`/`onNotificationsChanged`, a plain `window` `CustomEvent`) that both sides now use: this page's mark-read actions dispatch it, the header's hook listens and refreshes - without introducing a full notifications Redux slice for what's fundamentally two views of the same small dataset.
- **Reused almost everything from earlier modules on purpose**: `notificationService.js` (list/markAsRead/markAllAsRead/getUnreadCount) and the repository's `alert` populate were both already built in Module 5 for the header dropdown - this module is the paginated, filterable "full view" over the same data, plus `AlertSeverityChip` reused directly from Alerts rather than re-implementing severity coloring.
- **Verified with a real theft alert's full fan-out, not synthetic rows**: triggered one real theft alert and confirmed both the `email` and `in_app` notification records it produces render correctly - including the email row's real `Failed` delivery status (this environment's known, pre-existing SMTP-not-configured limitation, not a bug), which the in-app row doesn't share since it delivers over the already-working Socket.IO channel.

## Module 22 - Audit Logs

The read-only company-scoped audit trail at `/audit-logs` - purely a list/detail view over data a global mutation-capture middleware and explicit auth-event hooks have been recording automatically since Module 1's `app.js`, this module never writes anything itself.

- **Investigated an apparent gap and confirmed it's correct behavior, not a bug**: filtering by action "Register" showed zero rows even for an account that had just registered. Traced it to `auth.service.js`'s register hook, which hardcodes `company: null` on that entry - deliberately, since the company genuinely doesn't exist yet at the moment of registration. Since `GET /audit-logs` is strictly company-scoped, an entry with `company: null` can never surface in any company's view. This is the correct security boundary (an audit trail scoped to a company shouldn't leak pre-tenant or unauthenticated events), not something to patch - confirmed by reading the actual hook rather than assuming the filter was broken.
- **Found and fixed a real DOM-nesting bug**: the detail dialog's `Stat` helper rendered every value inside a `Typography variant="body2"` (a `<p>` tag), but the Method/Status-code stats pass a `<Chip>` or another `<Typography>` as `value` - a block-level `<div>` (or a second `<p>`) nested inside a `<p>` is invalid HTML, and React warned about it in the console on every dialog open. Fixed by rendering the value line as `component="div"` instead.
- **Scoped populate, checked the test suite first, same discipline as every module since Alerts**: added a `user` populate to `auditLog.repository.js`'s `list()` only - one existing test asserts `entry.company` as a raw id string on this exact endpoint, so `company` stays untouched; `user` has no such assertion, and all 12 tests still pass with it populated.
- Verified end-to-end with a real vehicle creation: the detail dialog shows the exact request body sent, with the redaction working as designed (no `password`/token fields ever appear, even though the raw body genuinely contained other fields).

## Module 23 - Error Pages

Real 404 and 403 screens, replacing two long-standing gaps: `AppRouter.jsx`'s catch-all used to silently `<Navigate to="/" replace />` on any bad URL with zero explanation, and `ProtectedRoute.jsx`'s permission-denied branch was a bare `Alert` with no way back. Both new pages (`NotFoundPage`, `ForbiddenPage`) follow `ComingSoonPage`'s existing circular-icon-badge card style rather than inventing new visual language.

- **Confirmed the routing structure before assuming where each page needed to live**: traced that the per-feature `<ProtectedRoute permission={...} />` guards are always nested *inside* `DashboardLayout` in `AppRouter.jsx`, so a permission failure was never actually a full-screen takeover - the sidebar/header were already there, just wrapping an ugly bare alert. `ForbiddenPage` renders inline at `60vh` for that reason; `NotFoundPage` is a standalone full-screen layout instead, since a bad URL can be hit while fully unauthenticated, before any shell exists.
- **Verified the 403 case with a real lesser-privileged session, not a mocked permission check**: invited a real `viewer`-role user via the existing Users module, set a known password directly in the dev database (the same technique the backend's own test suite uses for driver/viewer test accounts, since invited users only get a random unknown temp password otherwise), logged in as them, confirmed Settings is correctly absent from their sidebar, then navigated to `/settings` directly anyway and confirmed the real `ForbiddenPage` renders with the shell fully intact around it.
- Verified the 404 case in both an unauthenticated and an authenticated session, confirming the URL bar genuinely stays on the bad path (no silent bounce) and the "Go to dashboard" button correctly returns to `/`.
- Left the existing `ErrorBoundary` (uncaught render errors, i.e. the 500 case) untouched - it already followed the same card-based visual family from when it was built, nothing to reconcile.

## Module 24 - Theme Customization

Personal appearance preferences on the Profile page (Module 20) - a proper Light/Dark/System theme choice (upgrading Module 5's binary toggle), five accent-color presets, and a table-density option. Deliberately not on the company-wide `/settings` page (Module 19, server-persisted, `setting:manage` only) - this is per-browser, client-only state every user controls for themselves, so it lives with their own profile instead. No backend involved at all.

- **"System" is now genuinely live, not just a one-time fallback**: the old toggle only ever *read* the OS preference once at load to pick an initial light/dark value; there was no `'system'` mode a user could return to, and no way for it to react if the OS preference changed while the tab was open. Added a real `mode: 'system'` value plus a `matchMedia` change-event listener in `App.js` that dispatches `setSystemPrefersDark` - verified by emulating the OS color scheme mid-session and confirming the header background switched live with zero manual interaction, not just on reload.
- **Found and fixed a real bug of my own making before it shipped**: `Header.jsx`'s dark/light toggle icon read the raw stored `theme.mode` to decide which icon to show - correct when mode was always literally `'light'`/`'dark'`, but wrong the moment `'system'` became a valid stored value (the icon would freeze on one state regardless of the actual resolved appearance). Fixed by reading the new `selectEffectiveThemeMode` selector instead of the raw slice value; verified the icon flips correctly in both Dark and System-resolved-to-dark states.
- **Density reaches every table in the app through one shared component, not by touching 20+ pages**: added a single `useSelector` read inside `components/common/DataTable.jsx` (the one component every list module already renders through) rather than threading a `density` prop through every page. Verified against a real DataGrid: 52px rows in Comfortable vs. 36px in Compact, on the same data, no per-page changes needed.
- **Accent presets never touch status colors**: `getPalette(mode, accentColor)` only swaps `primary`/`secondary` - severity/status chips (alert severity, vehicle status, theft/maintenance status) keep their fixed meaning regardless of accent choice, confirmed visually (a green "Active" status chip stayed green under every accent tested).
- All three preferences (mode, accent, density) verified to survive a full page reload via `localStorage`, matching the existing pattern the old theme toggle already established.

## Module 25 - Final Optimization

The closing module - one real structural change (route-based code splitting) plus a final health check across the whole 24-module build, rather than a grab-bag of small tweaks.

- **Measured before touching anything**: a baseline production build (`npm run build`) showed a single `index.js` at **2,064.59 kB (613.43 kB gzipped)** - every one of the 24 modules' pages, plus Leaflet, Recharts, and MUI X DataGrid/DatePicker, all loaded on *every* page view, including the public login screen, since `AppRouter.jsx` imported every page eagerly at the top of the file.
- **Converted every page-level import to `React.lazy()`**, wrapped in a single `<Suspense>` boundary in `AppRouter.jsx` (fallback reuses the existing `LoadingSpinner`) - no page component itself needed to change. Rebuilt and got real per-route chunks: `LoginPage` is now **1.78 kB**, with the heavy shared libraries split into their own chunks fetched only when a page that actually needs them is visited - `DataGrid` (397 kB), Recharts' `generateCategoricalChart` (383 kB), `leafletIconFix`/Leaflet (161 kB), `DatePicker` (141 kB).
- **Verified the split is real, not just a build artifact**: served the production build locally, captured actual network requests, and confirmed the login page's own request list contains zero references to DataGrid/Recharts/Leaflet chunks, then confirmed visiting Vehicles/Live Tracking/Fuel Monitoring each pulled in exactly the expected chunk on demand, with the pages still rendering correctly end-to-end against the real backend.
- **Noted, not chased, one caching observation outside this module's scope**: the DataGrid chunk was re-requested (not served from cache) on a second table page during local `vite preview` testing - that's an HTTP cache-header concern for whatever static host serves the built `dist/` in real production (Nginx/CDN config), not something `React.lazy()` or the build itself controls, and `vite preview` doesn't necessarily reflect real hosting cache behavior.
- **Final health check**: `npx eslint src` across the entire frontend - zero errors, zero warnings. Full backend suite re-run one last time for a project-wide sanity check.

## Folder structure

```
src/
├── api/            # axios instance (this module); per-domain API calls live in services/
├── assets/         # images, icons, static media
├── components/     # reusable components (common/ = cross-cutting, feature folders added per module)
├── layouts/         # page shells (DashboardLayout etc.) - added in Module 3
├── pages/           # route-level screens
├── routes/          # AppRouter + route guards
├── hooks/           # reusable hooks (useAuth, useSocket, etc.)
├── context/         # React context providers (socket context, etc.)
├── redux/           # store + slices
├── services/        # per-domain API service modules (authService, userService, ...)
├── utils/           # formatters, validators, helpers
├── constants/       # endpoints, roles, enums shared with the backend
├── theme/           # MUI theme (palette, typography)
└── styles/          # global CSS (Tailwind directives)
```

## Build complete

All 25 modules are built and verified end-to-end against the real backend - no dummy data, no mocked endpoints, at any point in this build. Every module above documents what was built, what was verified, and every real bug (frontend or backend) found and fixed along the way rather than glossed over.
