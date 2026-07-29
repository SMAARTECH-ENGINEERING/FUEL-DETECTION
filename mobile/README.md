# Fuel Theft Detection — Mobile App

React Native (Expo) client for the Smart Fuel Theft Detection & Fleet Tracking System, built module by module against the real `server/` backend API.

## Stack

Expo SDK 57 · React 19 · React Native 0.86 · React Navigation (native-stack, bottom-tabs, drawer) · Redux Toolkit · React Native Paper · Axios · React Hook Form · Socket.IO Client · Expo Secure Store / Notifications / Location / Device / FileSystem / Sharing · React Native Maps (live tracking, Module 9) · react-native-gifted-charts (charts, Module 4) · expo-image-picker + @react-native-community/datetimepicker (photos/dates, Module 6) · expo-clipboard (device API key copy, Module 8). Report export (Module 14) uses `expo-file-system/legacy` + `expo-sharing`, both already present, no new install. `expo-notifications` (installed since Module 1, first used in Module 15) drives local-only notification banners — see "Known items" for what that does and doesn't mean. Module 17 adds a client-only app-preferences layer (`settingsSlice.js`, persisted to Secure Store) for theme/units/notification-banner toggles, plus `src/utils/units.js` + `src/hooks/useUnits.js` for km/mi and L/gal display formatting — no new packages required.

## Folder Structure

```
mobile/
├── src/
│   ├── api/            axios instance, per-resource API services
│   ├── assets/
│   ├── components/     shared/reusable UI components
│   ├── constants/       config, enums
│   ├── context/
│   ├── hooks/
│   ├── navigation/      navigators (stack/tabs/drawer, role-based routing)
│   ├── redux/           store + slices
│   ├── screens/         one folder per feature module
│   ├── services/        non-API business logic (e.g. socket client, local storage helpers)
│   ├── theme/           React Native Paper light/dark themes
│   ├── utils/
│   ├── validations/     React Hook Form + schema validation
│   └── App.js           root component
├── App.js               thin entry re-export (registerRootComponent target)
├── app.config.js         Expo config (JS, not app.json — reads .env for the Android Maps key)
└── package.json
```

## Setup

1. Copy the env file and point it at your backend:
   ```
   cp .env.example .env
   ```
   Edit `EXPO_PUBLIC_API_URL` / `EXPO_PUBLIC_SOCKET_URL`:
   - Android emulator → use `http://10.0.2.2:5000/...` instead of `localhost`.
   - iOS simulator → `localhost` works as-is.
   - Physical device → use your dev machine's LAN IP (e.g. `http://192.168.1.20:5000/...`); the phone cannot resolve `localhost` to your PC.

2. Install dependencies (already run once during scaffolding — re-run after pulling changes that touch `package.json`):
   ```
   npm install
   ```

3. Start the dev server:
   ```
   npm start
   ```
   Then press `a` (Android emulator), `i` (iOS simulator, macOS only), or scan the QR code with Expo Go on a physical device.

## Environment Variables

| Variable | Purpose | Default |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | REST API base URL (includes `/api/v1`) | `http://localhost:5000/api/v1` |
| `EXPO_PUBLIC_SOCKET_URL` | Socket.IO server URL | `http://localhost:5000` |
| `EXPO_PUBLIC_API_TIMEOUT` | Axios request timeout (ms) | `15000` |

`EXPO_PUBLIC_*` vars are inlined at build time by Expo — restart the dev server after editing `.env`.

## Known items for later modules

- **App identifiers**: `app.config.js` uses placeholder `com.sepl.fueltheftdetection` for `ios.bundleIdentifier` / `android.package`. Update before any real device/store build if you have a different reverse-domain identifier.
- **Cookie-based refresh token — needs on-device verification**: the backend sets the refresh token as an httpOnly cookie and (per your call) the app relies on the platform's native cookie jar (OkHttp/NSURLSession) to carry it automatically via axios's `withCredentials: true`, the same way a browser would — including across app restarts, since "Remember Me" depends on that. This should work by default on both platforms, but hasn't been confirmed on a real device/emulator yet. Test it explicitly: log in with Remember Me checked, fully kill the app, reopen it, and confirm you land on the Dashboard instead of Login. If it doesn't persist, the fallback is a mobile-aware backend change so `/auth/login` and `/auth/refresh-token` also return the raw `refreshToken` in the JSON body (the backend's refresh/logout endpoints already accept `body.refreshToken` as a fallback — they just don't emit it today).
- **Role list mismatch**: the master spec lists 6 roles (adds "Maintenance Manager"), but the backend's actual `roles` constant currently has 5 (`super_admin, company_admin, fleet_manager, driver, viewer`, no `maintenance_manager`). `src/constants/roles.js` mirrors the real backend list; add `maintenance_manager` there and to `src/navigation/navItems.js` if/when the backend gains that role.
- **Reset Password is manual-token entry, not a deep link**: the backend's forgot-password email links to `${env.clientUrl}/reset-password/:token` — the **web** app, not this one. `ResetPasswordScreen` has the user paste that token in manually. Wiring a real `fueltheftdetection://` deep link (app.json already has the `scheme`) is a possible future improvement, not done here.
- **Change Password**: built in Module 16 (`ChangePasswordScreen`). Since the backend revokes the refresh cookie on password change (same as a forced session expiry), it logs the user out locally afterward with an explanatory message — reused `authSlice`'s logout-message mechanism (renamed from `sessionExpiredMessage`/`dismissSessionExpiredMessage` to the more general `logoutMessage`/`dismissLogoutMessage` to fit both cases).
- **super_admin company scoping**: many backend endpoints (dashboard, devices, geofences, maintenance, reports, predictions, billing...) 400 for `super_admin` without an explicit `company` query param, since that role has no company of its own. `useCompanyScope()` (`src/hooks/useCompanyScope.js`) + `<CompanyPicker />` (`src/components/CompanyPicker.js`) solve this once — every later module should spread `useCompanyScope().params` into its API calls rather than re-solving it. `InviteUserScreen` is the first module besides Dashboard to actually consume this (via `companyId`, not just `params`, since the backend wants it in the POST body there, not a query string).
- **List/pagination convention**: every backend list endpoint uses the same shared `paginateQuery` helper, so the `{data, meta: {page, limit, total, totalPages}}` shape `userManagementSlice` handles is the one every future list-based module (Vehicles, Drivers, Devices, Trips, Alerts...) will also get — copy `userManagementSlice.js`'s fetch/append/loadMore pattern rather than re-deriving it.
- **Header convention for real (multi-screen) feature stacks**: `AppDrawerNavigator.js` has a `SELF_MANAGED_HEADER_ROUTES` list — a drawer item whose placeholder was replaced by a real `Stack.Navigator` (like `UserManagementStack`, `VehicleManagementStack`, `DriverManagementStack`, `DeviceManagementStack`) needs its route added there so the Drawer stops rendering a duplicate header on top of the stack's own. Forgetting this step produces a double header, not a crash — easy to miss visually if you're not looking for it.
- **Detail screens hold a local copy, not live redux state**: `VehicleDetailScreen`/`DriverDetailScreen`/`DeviceDetailScreen` (like `UserDetailScreen`) receive their record via navigation params and keep a local `useState` copy, patched in place after actions they own directly (photo upload, assign/unassign driver, install/uninstall vehicle, retire-reactivate/terminate-reactivate/decommission-reactivate — all of which return enough info to merge safely). Edits from `Edit*Screen` deliberately navigate all the way back to the List instead of back to Detail, because the update endpoints' responses don't come back with `assignedDriver`/`assignedVehicle`/`vehicle` populated — merging naively would silently replace a populated object with a bare ID. If a future module's detail screen needs to reflect an edit without losing populated fields, follow this same "let the list refetch" pattern rather than trying to merge the raw update response.
- **Driver profiles require an existing driver-role user first**: `POST /drivers` only attaches license/profile data to a user who already exists with `role: driver` (created via User Management's invite flow) and doesn't already have a profile — it never creates the person. `AddDriverScreen` enforces this with a picker computed client-side as `(users with role=driver) minus (users who already have a driver profile)`, since there's no dedicated backend endpoint for that difference. If that computation ever needs to scale past ~100 users per company, it should move server-side.
- **Device↔Vehicle is many-to-one, unlike Driver↔Vehicle**: a vehicle can have multiple devices installed simultaneously (e.g. a GPS tracker and a separate fuel sensor) — the backend enforces no 1:1 constraint on that side, only that a given *device* can't be installed twice. So `DeviceDetailScreen`'s install picker lists all active vehicles, unlike `VehicleDetailScreen`'s assign-driver picker, which filters to unassigned drivers only. Don't copy that filtering logic here.
- **Device API keys are true one-time secrets**: `POST /devices/:id/api-key` returns the raw key only in that single response — the backend never stores or exposes it again (only a hash). `DeviceDetailScreen` never puts it in redux or persists it anywhere; it lives only in local component state for the reveal dialog and is discarded on close. Any future module touching device credentials should keep that same discipline.
- **Android maps need your own Google Maps API key**: `react-native-maps` has no non-Google rendering path on Android (iOS uses Apple Maps and needs nothing). Set `EXPO_PUBLIC_ANDROID_MAPS_API_KEY` in `.env` (a free key with "Maps SDK for Android" enabled from the Google Cloud Console works) — without it the map renders blank/grey, not a crash. This bakes into native config via `app.config.js`, so a plain JS reload isn't enough after setting it; restart with `npx expo start -c` (clears the config cache) and rebuild if you're on a dev client/EAS build, not just Expo Go.
- **`driver` has no `gps:read` permission**: the role-permission matrix never grants drivers GPS access, but the bottom-tab bar (Dashboard/Tracking/Alerts/Profile, built in Module 2) is intentionally the same 4 tabs for every role — Tracking isn't filtered out for `driver` the way Drawer items are. `TrackingScreen` handles this by catching the 403 from `dashboardApi.getVehiclesOverview` and showing a clear "you don't have permission" message instead of crashing or showing a generic error. If this should instead be hidden entirely for `driver`, that requires making `MainTabNavigator` role-aware, which wasn't done here — flagging in case that's wanted later.
- **`/gps/fleet` and `GET /geofences` have no `company` query param at all** (not even for `super_admin`, unlike literally every other list endpoint in this app) — the geofence validator would 400 on an unrecognized query key, and `/gps/fleet`'s response doesn't even include `company` per record to filter by client-side. `TrackingScreen` sidesteps the GPS one entirely by using `dashboardApi.getVehiclesOverview` (Module 4's endpoint, which *is* correctly company-scoped and conveniently also carries `fuelLevel`) as the vehicle+location snapshot, then layers live socket updates on top. Geofences don't have an equivalent already-scoped alternative, so those are fetched unscoped and filtered by `g.company === companyId` client-side for `super_admin`.
- **No engine status data available yet**: the spec calls for showing engine status on Live Tracking, but no endpoint (GPS, dashboard, or the socket) currently exposes `Telemetry.engineStatus` — it's written to the database but never read back out anywhere. `TrackingScreen`'s vehicle detail card omits it rather than showing something fake; a future module (or a small backend addition) would need to expose it first.
- **Profile's Company section finally unblocks new `company_admin` accounts**: `POST /companies` (create-your-own-company, one-time) was a real, working backend endpoint that nothing in this app had ever called — every module since Module 4 has had a "you must create your company first" error path for a `company_admin` whose `user.company` is still `null`, but there was no screen to actually do that. `CompanyProfileScreen` now handles both cases: no company yet → a create form; company exists → view (and, for `company_admin` specifically, edit) it. `fleet_manager` gets view-only (matches their `company:read`-without-`update` permission); `driver`/`viewer`/`super_admin` don't see this section at all (the first three have no `COMPANY` permission, and `super_admin` has no personal company). `isActive`/`subscriptionPlan` are shown but never editable here — the backend strips those from a non-`super_admin`'s update payload regardless.
- **No self-service way to see driver-specific (license) info from Profile**: a `driver`-role user has no `driver:read` permission and there's no `/drivers/me` endpoint, so there's no way for them to look up their own `Driver` document's id to fetch it. `ProfileHomeScreen` only shows the underlying `User` fields (name/email/phone/role) for every role, including `driver` — license number/expiry/etc. simply aren't reachable from the client today.
- **Company creation reuses the existing company picker's read pattern, but is a distinct write**: `companyApi.js` grew from Module 4's read-only `listCompanies()` to include `createCompanyForSelf`/`getCompanyById`/`updateCompany` — still explicitly *not* a full Company Management module (no list-all/deactivate/reactivate UI for arbitrary companies exists, and still shouldn't per the earlier flag in Module 1/2). `createCompanyForSelf` is kept separate from the `unwrap`-to-just-`company` convention the other three functions use, since `POST /companies` uniquely returns `{ company, user }` and the caller needs both (the `user.company` field is what confirms the attach succeeded).
- **GPS socket is scoped to the Tracking screen's lifecycle, not app-wide**: `gpsSocket.js` connects on focus and disconnects on blur/unmount (via `TrackingScreen`'s `useFocusEffect`), rather than staying connected for the whole authenticated session. This was a deliberate battery/data tradeoff — live position updates aren't useful while the user is on any other screen. If a future module (e.g. a persistent "vehicle nearby" background alert) needs GPS push outside this screen, it'll need its own connection lifecycle, not reuse this one as-is.
- **Fuel Monitoring has no fleet-wide endpoint — everything is per-vehicle**: unlike every other module, `/fuel/*` always requires a `vehicleId` in the path. `FuelMonitoringStack` is a picker (reusing Module 6's `vehicleSlice` — no new list state needed) → `FuelVehicleDetailScreen`, not a List → Detail CRUD pair. There's nothing to "add" or "edit" here; it's read-only telemetry-derived data.
- **Theft alerts are shown read-only in Fuel Monitoring**: `FuelVehicleDetailScreen` still just lists a vehicle's theft alerts with a hint pointing to Alerts — the actual acknowledge/resolve/false-positive workflow (`PATCH /theft-alerts/:id/status`) now lives in `AlertDetailScreen` (Module 12), reusing the same `theftAlertApi.js` rather than duplicating anything.
- **Query params with literal bracket keys**: `/fuel/*/history`, `/gps/*/history`, and `/fuel/*/events`'s date-range filters are Express/`qs`-style `timestamp[gte]=...` params. Axios's default object-param serialization for nested objects isn't reliably equivalent, so both `RoutePlaybackSheet` (Module 9) and `FuelVehicleDetailScreen` pass the bracket key as a literal flat string (e.g. `{'timestamp[gte]': since.toISOString()}`) rather than a nested `{timestamp: {gte: ...}}` object. Follow this same pattern for any future date-range query, don't rely on axios to nest it correctly.
- **`RoutePlaybackSheet` moved to `src/components/`**: originally a Module 9 (Tracking)-only piece, it's now shared — `TripDetailScreen` reuses it via a `fixedRange` prop (`{since, until}`) that replaces the adjustable 1h/6h/24h/7d preset menu with a caller-supplied fixed window, since a trip's own start/end isn't something the user should be able to change. Any future module needing route playback over an explicit time range (not just "recent") should use this same prop rather than adding a new component.
- **Trips have no fuel field — "Fuel Used" is computed, not stored**: the `Trip` model has no fuel data at all. `TripDetailScreen` calls `fuelApi.getConsumption(vehicleId, {'timestamp[gte]': trip.startTime, 'timestamp[lte]': trip.endTime})` (Module 10's endpoint) for completed trips to derive it honestly from real telemetry, rather than showing nothing or fabricating a number. It's unavailable while a trip is still `in_progress` (no `endTime` yet) — shown as "Available once the trip completes," not an error.
- **`driver` role trip scoping is entirely server-side**: `GET /trips` automatically returns only that driver's own trips when called by a `driver`-role user (via their linked driver profile) — `TripListScreen` doesn't special-case this beyond hiding the vehicle-filter button for that role (filtering by vehicle is redundant when the list is already just their own trips). No client-side driver-ID filtering was needed or added.
- **Only 3 of the spec's alert types actually exist**: the master spec lists Fuel Theft, Overspeed, Engine Idle, Geofence Violation, Device Offline, Low Fuel, and Maintenance Due as alert categories, but the backend's `Alert` model (`ALERT_TYPES`) only ever produces `theft`, `geofence`, and `maintenance` — overspeed/engine-idle/device-offline/low-fuel have no emitting source anywhere in this backend. `src/constants/alert.js` mirrors the real 3, and the type filter only offers those — not fabricated categories.
- **Two independent status systems on one Alert screen**: the generic `Alert` (unread/read/dismissed — a shared team-inbox state, not per-user) and, only for `type: 'theft'`, the underlying `TheftAlert`'s own investigation workflow (open/acknowledged/resolved/false_positive) are separate state machines on separate records. `AlertDetailScreen` shows both sections independently — dismissing the generic alert doesn't resolve the theft investigation and vice versa. The theft action buttons mirror the backend's `ALLOWED_TRANSITIONS` client-side (open→any, acknowledged→resolved/false_positive, both terminal) so an already-resolved alert simply shows no further action buttons rather than offering one that 400s.
- **Alerts tab became a nested stack**: `MainTabNavigator.js` now has a `SELF_MANAGED_HEADER_TABS` list (the tab-level counterpart to `AppDrawerNavigator`'s `SELF_MANAGED_HEADER_ROUTES`) — the Alerts tab's component is `AlertsStack`, a real `Stack.Navigator`, so the Tab.Navigator's own header is hidden for that one tab to avoid doubling up. If Dashboard or Tracking ever grows into a List→Detail flow too, add it to this list the same way.
- **`getAlertById` populates `sourceId`; list and mutation responses don't**: same populate-loss pattern as Modules 6–8 — `AlertDetailScreen` always fetches fresh via `getAlertById` (never trusts a nav-param object for the detail view) and, after mark-read/unread/dismiss or a theft-status update, merges only the specific changed fields into local state rather than replacing the whole object, so the populated `sourceId` section never silently disappears after an action.
- **`GET /geofences` has no `company` filter, and there's no populate-loss risk on update**: same "no company query param at all" gap as `/gps/fleet` (Module 9) — `GeofenceListScreen` does one bounded fetch (`limit: 100`, no infinite scroll) and filters client-side by `g.company === companyId` for `super_admin`, rather than trying to reconcile server-side pagination totals with a client-side filter. Unlike Vehicles/Drivers/Devices though, geofences have no populated relations to lose on update (`vehicles` is *never* populated anywhere, including on create/list/detail — display always needs a separate vehicle-list fetch to resolve IDs to names), so `EditGeofenceScreen` safely navigates straight back to `GeofenceDetailScreen` with the fresh response, unlike those modules' "always go back to the List" rule.
- **Nav role gap found and fixed**: `DRAWER_ROUTES.GEOFENCES` was scoped to `MANAGERS` only since Module 2 (written before this module's backend contract was read), but the backend actually grants `viewer` `geofence:read`. Corrected to `[...MANAGERS, VIEWER]` — worth checking for the same class of stale role list on any earlier nav item if the backend's permission matrix changes later.
- **Geofence shapes are drawn by tapping the map, not dragged/resized**: `GeofenceShapeEditor` (new, `src/components/`) uses `MapView`'s built-in `onPress` — tap once to place a circle's center (paired with a numeric radius input), or tap repeatedly to place polygon vertices (min 3, with Undo/Clear) — deliberately not a drag-to-resize/drag-to-reshape interaction, which would need a gesture library this app doesn't have. Reused identically by Add and Edit.
- **Reports only export CSV, never PDF**: the backend's 6 report endpoints (`fleet-summary`, `trips`, `fuel`, `theft`, `maintenance`, `alerts`) support `format=json|csv` — nothing else. The spec's "PDF Export" has no server-side equivalent, and building a client-side PDF renderer would mean re-implementing report layout independent of (and possibly inconsistent with) the real data shape, so it wasn't done. "Export & Share CSV" is real and functional (opens fine in Excel/Sheets/Numbers, satisfying the spec's "Excel Export" + "Share Reports" honestly); PDF would be a legitimate future addition (e.g. `expo-print`) if wanted.
- **`expo-file-system`'s API changed substantially in this SDK — used `expo-file-system/legacy` deliberately**: the main `expo-file-system` export in SDK 57 replaced the classic `FileSystem.writeAsStringAsync`/`documentDirectory` functions with a new class-based `File`/`Directory`/`Paths` API — and the *old* functions now hard-`throw` at runtime if imported from the main package (not just deprecated). Rather than gamble on the new API's exact synchronous-write semantics untested, `ReportDetailScreen` explicitly imports from `expo-file-system/legacy`, which still ships the well-established functional API unchanged. If a future module wants the new API's advantages (e.g. `File.downloadFileAsync`), evaluate it deliberately rather than copying this import path by habit.
- **No separate "Driver Reports" or "Vehicle Reports" endpoints**: the spec lists these as distinct report categories, but the backend has no driver-specific report at all, and per-vehicle breakdowns are embedded *inside* 5 of the 6 real reports (`byVehicle` arrays) rather than being their own endpoint. `src/constants/report.js` only lists the 6 that actually exist.
- **"Push Notifications" are local-only, not true remote push**: the backend's own code comment confirms it explicitly — only `email` and `in_app` channels exist; there is no FCM/APNs token registration or push provider configured anywhere in this backend. `notificationSocket.js` triggers a real native notification banner via `expo-notifications` when a live `/notifications` Socket.IO event arrives, but that only works while this app's JS process is alive with the socket connected — not when the app is fully killed or the device has been offline a while, which is what "push notifications" normally implies. If true background push is wanted later, it needs a backend push-provider integration first (there's nothing to point the client at yet).
- **Notifications socket is app-wide, unlike the GPS socket**: `connectNotificationSocket()`/`disconnectNotificationSocket()` are tied to `AppDrawerNavigator`'s mount/unmount (i.e. the whole authenticated session), not a single screen's focus like Module 9's `gpsSocket.js` — deliberately, since the point of a notification is knowing about it regardless of which screen you're on. It also needs no `company` query param at all (unlike the GPS namespace) since it joins a per-user room, not a per-company one.
- **Notifications navigate into Module 12's existing Alert detail screen, not a duplicate**: since `list` already populates the underlying `alert` with everything needed for the list row, tapping a notification calls `navigation.navigate(DRAWER_ROUTES.HOME, { screen: TAB_ROUTES.ALERTS, params: { screen: ALERT_ROUTES.DETAIL, params: { alertId } } })` — a nested cross-navigator jump from a Drawer screen into a Tab's nested stack. This relies on React Navigation bubbling an unrecognized route name up to the parent navigator; worth testing carefully (see below) since it's a less common pattern than this app's other in-stack navigation.
- **Drawer badge required a custom label, not a `badge` prop**: `DrawerItem` (from `@react-navigation/drawer`) has no built-in `badge` prop in this version — `CustomDrawerContent.js` passes a function to `label` instead, rendering the text plus a Paper `Badge` manually for the Notifications item only.
- **Two distinct "Settings" concepts, deliberately not merged**: the backend's `Settings` model (`/settings`, gated by `setting:read`/`setting:manage`) is a **company-level** resource — five detection-tuning thresholds (fuel-event %, theft severity %, theft stationary distance/speed, timezone) that only `company_admin`/`super_admin` can view or edit, and it affects backend alert-generation logic, not the app itself. The new client-only preferences (theme, units, notification-banner toggle) are **per-device**, stored only in Secure Store, never sent to the backend, and visible to every role. `SettingsScreen` shows the client prefs to everyone and the Detection Thresholds form only when `canManageThresholds` (mirrors the `setting:manage` permission), including the same `useCompanyScope()`/`<CompanyPicker />` gating `super_admin` needs everywhere else — don't conflate the two when extending either.
- **Unit conversion is display-only, never applied to data-entry forms**: `formatDistance`/`formatSpeed`/`formatVolume`/`formatEfficiency` (`src/utils/units.js`) convert km/L to mi/gal for on-screen text across Dashboard, Vehicle/Fuel/Trip/Report/Alert detail screens, Tracking, and route playback — but `AddVehicleScreen`/`EditVehicleScreen` (odometer, tank capacity) and `GeofenceShapeEditor`/geofence forms (radius) deliberately stay literal metric input fields, since the backend always stores km/liters internally and round-tripping a converted value back through validation risked silent precision drift for no real benefit. If a future module wants imperial *input*, it needs its own explicit conversion-on-submit logic, not a reuse of the display formatters.
- **Chart data needs raw numbers, not formatted strings**: `react-native-gifted-charts` (Dashboard's distance trend) can't consume `formatDistance`'s string output, so `units.js` also exports `distanceValue`/`distanceUnitLabel` (raw numeric conversion + unit label separately) for that one case — string formatters and raw-value converters are intentionally separate exports, not one function with a format flag.
- **`createFeatureStack.js` removed**: it was Module 2's placeholder-to-real-stack bridge; as of this module every drawer item is a real screen or `Stack.Navigator`, so the helper had zero remaining references and was deleted rather than left dead. If a future role/nav change ever needs a new placeholder-style route again, don't resurrect this file from history without checking whether the newer pattern (a real single-screen component, like `SettingsScreen`) fits better.
- **`App.js` restructured to read Redux before rendering the theme**: reading `state.settings.theme` (for light/dark/system) requires being inside `<ReduxProvider>`, but the root `App()` wasn't. Solved with a `ThemedApp()` component rendered *inside* `ReduxProvider` that combines `useColorScheme()` with the stored preference (`system` falls back to the OS value) to compute the actual Paper theme; `App()` itself is now just `GestureHandlerRootView > ReduxProvider > ThemedApp`. `Bootstrapper` now awaits both `bootstrapSession()` and `bootstrapPreferences()` in parallel before rendering the real navigator.
- **Language preference is explicitly not built**: the spec's Settings screen implies a language switcher, but this app has no i18n infrastructure (no string catalog, no `react-i18next`/`expo-localization` wiring) — `SettingsScreen` shows a static "Language: English (more languages coming soon)" note rather than a toggle that silently does nothing. Building real localization would mean re-authoring every screen's strings through a translation layer, which is out of scope for this module.
- **`expo-notifications@57.0.7` crashes on Android in Expo Go, patched via `patch-package`**: the package's `DevicePushTokenAutoRegistration.fx.js` runs automatically the moment the package is imported (a side-effect file), calling `addPushTokenListener` unconditionally — which on Android inside Expo Go throws a hard, uncaught `Error` (`warnOfExpoGoPushUsage.js`), unlike iOS where the same situation only `console.warn`s. This fires purely from importing `expo-notifications`, regardless of whether app code ever touches a push token — this app never does (see above, local-only banners). Rather than downgrade the Expo SDK or drop the package, `patches/expo-notifications+57.0.7.patch` (applied via a `postinstall` script — run `npx patch-package` manually if you ever skip `npm install`'s lifecycle scripts) downgrades that one throw to the same `console.warn` iOS already gets. The real, Expo-recommended fix long-term is a development build instead of Expo Go (the error message's own suggestion) — this patch is the pragmatic stopgap for staying on Expo Go day-to-day.

## Testing Instructions (Module 1)

There's no app-specific logic yet to unit test — this module only verifies the scaffold boots:

1. `npm start` in `mobile/`.
2. Open on a simulator/emulator/device.
3. Expect: a brief splash (activity indicator), then a screen titled "Fuel Theft Detection" reading "Project Setup Complete — Navigation module builds the real app here."
4. Toggle your device's system light/dark mode and confirm the screen background/text follow it (confirms the Paper theme + `useColorScheme` wiring).

## Testing Instructions (Module 2 — superseded by Module 3 below)

Module 2 shipped with a dev-only role-picker bypass on Login so navigation and role-filtering could be tested before real auth existed. Module 3 removed that bypass — use the Module 3 instructions instead.

## Testing Instructions (Module 3)

Requires the real backend running (`server/`) and reachable at your `EXPO_PUBLIC_API_URL` — a real user with a known email/password in your dev database (register one via `POST /auth/register` or your existing seed data if you don't have one).

1. `npm start`, open the app — you land on the real **Login** screen.
2. Try an invalid password → confirm the "Invalid email or password" error appears under the form (not a crash), and the button stops spinning.
3. Log in with valid credentials, **Remember Me checked** → confirm you land on the role-appropriate Dashboard (bottom tabs) with the drawer filtered to that user's role, and the drawer header shows their real name.
4. Kill the app fully and reopen it → confirm auto-login (no Login screen flash) — this is the cookie-jar behavior flagged above; if you land on Login instead, that's the signal the fallback plan is needed.
5. Log out via the drawer → confirm you're back on Login, and reopening the app now does *not* auto-login (rememberMe was cleared).
6. Log in again with **Remember Me unchecked**, then kill and reopen the app → confirm it does *not* auto-login.
7. Tap "Forgot password?" → submit an email → confirm the generic "check your email" message (not a form error, even for an unregistered email — this matches the backend's intentionally vague response).
8. From there tap "I have a reset code" (or from Login → Forgot Password → "Already have a reset code?") → paste a real token from the backend's console/log output (email sending may not be configured locally) → set a new password → confirm success, then log in with the new password.
9. To exercise the token-refresh path directly: log in, wait ~15 minutes (access token expiry) without touching the app, then navigate to any drawer screen → confirm the app transparently refreshes and the screen loads (no forced logout). If the refresh cookie is rejected, confirm you're bounced to Login with the "Your session has expired" message instead of a silent failure.

## Testing Instructions (Module 4)

Needs at least one company with some vehicles/trips/fuel events/alerts already in your dev database for the numbers to be non-zero (empty-fleet zeros are also a valid state to check — the screen shouldn't error, just show zeros).

1. Log in as `company_admin`, `fleet_manager`, `driver`, or `viewer` → land on Dashboard → confirm it loads directly (no company picker) and shows Fleet Summary / Connectivity / Today / Alerts & Maintenance stat tiles plus a 7-day distance chart, all populated from real data (cross-check a number or two against MongoDB directly if unsure).
2. Pull down to refresh → confirm the existing numbers stay visible while refreshing (not replaced by a blank/skeleton state), then update.
3. Log in as `super_admin` → confirm you see a "Select a company" prompt with a company picker instead of stat tiles (no 400 error, no blank crash).
4. Pick a company from the picker → confirm the dashboard loads for that company. Switch to a different company via the same picker → confirm the numbers change accordingly.
5. Tap the "Unread Alerts" stat tile and the "Live Tracking"/"Alerts"/"Reports" Quick Action buttons → confirm each navigates to the right tab/drawer screen (Reports specifically checks that navigating from a nested tab screen into a parent Drawer screen works).
6. Turn off Wi-Fi/data, pull to refresh → confirm a network-error message appears rather than a stuck spinner or crash, and that retrying after reconnecting works.

## Testing Instructions (Module 5)

Requires a `company_admin` (or `super_admin` with a company selected on Dashboard first) with at least a couple of team members already in the database, plus enough users (20+) to test pagination if you want to exercise "load more".

1. Log in as `driver` or `viewer` → confirm the drawer does **not** show "User Management" at all (nav-level gating, unchanged from Module 2).
2. Log in as `company_admin` → open User Management → confirm the list loads with name/email/role badge/status badge per row, and the header shows a single hamburger + title (no doubled header — this is the `SELF_MANAGED_HEADER_ROUTES` case called out above).
3. Type into the search box → confirm results filter after you stop typing (debounced, not per-keystroke) — try a name and an email fragment. Use the Role and Status filter buttons together with search → confirm they combine (AND, not OR).
4. Scroll to the bottom of a long list → confirm more results load automatically (if you have 20+ users) with a small spinner, not a duplicate fetch or a stuck screen.
5. Pull to refresh → confirm it works and resets any active filters' results without losing the filter selections themselves.
6. Tap the FAB → Invite a user with role "Driver" → confirm success returns you to the list and the new user appears (list re-fetches on screen focus). Try inviting a duplicate email → confirm the "already exists" error surfaces in the form, not a crash.
7. Tap into a non-admin user → confirm Edit and Deactivate/Reactivate buttons are visible; edit their name/phone/role and save → confirm it's reflected back on the list. Deactivate them → confirm the confirmation dialog appears, and after confirming they show as "Inactive".
8. If you have a second `company_admin` or any `super_admin` account visible in the list, tap into it → confirm Edit/Deactivate are hidden with the "don't have permission" message (unless you're logged in as `super_admin`, who should see the actions).
9. Tap into your own account row (the one you're logged in as) → confirm it shows "Edit your own account from Profile" instead of Edit/Deactivate buttons.
10. Log in as `super_admin` without selecting a company on Dashboard first, then open User Management directly → confirm it shows a "select a company on the Dashboard first" message instead of an empty list or a 400-driven crash.

## Testing Instructions (Module 6)

Requires `driver` role visibility only via read access — log in as `company_admin`, `fleet_manager`, or `viewer` (all can see Vehicles per the existing nav gating), and have at least one existing driver profile with `status: active` and no vehicle assignment for the assign-driver test.

1. Open Vehicles → confirm the list shows registration/make/model/year, status + fuel type badges, and assigned driver name (or "Unassigned") per row.
2. Search and filter by Status and Fuel Type together → confirm they combine correctly; scroll to trigger "load more" if you have 20+ vehicles.
3. Tap the FAB → fill in a new vehicle (registration, make, model, year, fuel type, tank capacity are required) → submit → confirm it appears in the list. Try a duplicate registration number → confirm the "already exists"-style backend error surfaces in the form.
4. Open a vehicle's detail screen → tap the camera icon → choose "Choose from Library" → pick an image → confirm it uploads and displays (grant photo permission if prompted; deny it once to confirm a clear permission error shows instead of a stuck spinner).
5. On the same screen, tap "Assign Driver" → confirm the dialog lists only active, currently-unassigned drivers → pick one → confirm the detail screen immediately shows that driver's name/email without needing a refresh. Tap "Unassign" → confirm it clears back to the "Assign Driver" button.
6. Tap "Edit Vehicle" → change the make/model and the Status dropdown (active/maintenance/inactive only — confirm "retired" is *not* an option here) → save → confirm you land back on the Vehicles list (not the detail screen) and the change is reflected.
7. Back on a vehicle's detail screen, tap "Retire Vehicle" → confirm the dialog explains the consequence, and after confirming the badge updates to "retired" immediately (no navigation needed) and the button now reads "Reactivate Vehicle".
8. Filter the list by Status = Retired → confirm the retired vehicle shows up there and not under Status = Active.
9. Log in as `driver` → confirm "Vehicles" doesn't appear in the drawer at all (not in the `roles` list for that nav item, unchanged from Module 2).

## Testing Instructions (Module 7)

Requires at least one user invited with role "Driver" from User Management (Module 5) who does **not** yet have a driver profile, so you can exercise the Add flow.

1. Open Drivers → confirm the list shows each driver's name (from their linked user account), license number, status badge, and assigned vehicle (or "No vehicle assigned").
2. Search by a license number fragment → confirm it filters (this list only searches license number, not name/email — the backend doesn't index those on the Driver collection). Combine with the Status filter → confirm both apply together.
3. Tap the FAB → tap "Select User" → confirm the dialog only lists driver-role users who don't already have a profile (a driver-role user you already created a profile for in a previous test should **not** appear). Pick one, fill in license number and expiry date (both required), leave the rest blank, submit → confirm it appears in the list.
4. Try adding a driver profile for a user who already has one (if you have two+ driver-role users, create one profile, then reopen Add and confirm that user is now absent from the picker rather than letting you hit the backend's 409 "already has a driver profile" error).
5. Open a driver's detail screen → upload a photo (same camera/library flow as vehicles) → confirm it displays.
6. Tap "Edit Driver" → change the license class and Status (try each of active/on_leave/suspended/terminated) → save → confirm you land back on the Drivers list and the change is reflected.
7. On a driver's detail screen, tap "Terminate Driver" → confirm the dialog explains it doesn't touch their user account → confirm after confirming the badge updates immediately to "terminated" and the button flips to "Reactivate Driver".
8. If a driver has an assigned vehicle (assign one via Vehicle Management first if needed), open their detail screen → confirm the vehicle's registration number shows read-only with a hint to manage the assignment from Vehicle Management (no assign/unassign controls here — that's intentionally Vehicle Management's job).
9. Log in as `driver` → confirm "Drivers" doesn't appear in the drawer at all (unchanged nav gating from Module 2).

## Testing Instructions (Module 8)

Log in as `company_admin`, `fleet_manager`, or `super_admin` (with a company selected) — `viewer` and `driver` shouldn't see "Devices" in the drawer at all.

1. Open Devices → confirm the list shows serial number, device type, status badge, and installed vehicle (or "Not installed") per row.
2. Search by serial/IMEI/manufacturer/model and filter by Status + Device Type together → confirm they combine.
3. Tap the FAB → register a device (device type + serial number are the only required fields) → confirm it appears in the list. Try a duplicate serial number → confirm the backend's "already exists" error surfaces in the form.
4. Open a device's detail screen → tap "Install into Vehicle" → confirm the picker lists active vehicles (not filtered to "unassigned" ones — install a second device into the *same* vehicle afterward and confirm that's allowed, unlike driver assignment). Confirm the installed vehicle appears immediately without a refresh. Tap "Uninstall" → confirm it clears back to the install button.
5. Tap "Generate API Key" → confirm the warning dialog mentions the previous key stops working → confirm → confirm a one-time reveal dialog shows the raw key, the "Copy" button works (paste it somewhere to check) and changes to "Copied", and closing the dialog (via "Done") means the key is gone for good — reopening the device detail screen should show "Generated <timestamp>", never the key itself.
6. Tap "Edit Device" → change the manufacturer/model and the Status dropdown (active/inactive/maintenance/faulty only — confirm "decommissioned" is *not* an option) → save → confirm you land back on the Devices list.
7. Back on a device's detail screen, tap "Decommission Device" → confirm the badge updates immediately (no navigation needed) and the button flips to "Reactivate Device". Filter the list by Status = Decommissioned → confirm it shows up there.
8. Log in as `viewer` or `driver` → confirm "Devices" doesn't appear in the drawer at all.

## Testing Instructions (Module 9)

Requires `EXPO_PUBLIC_ANDROID_MAPS_API_KEY` set if testing on Android (see "Known items" above). Requires at least one vehicle with a device installed and actively reporting telemetry (location) for the live-update tests — if nothing reports in real time, you can still verify the static snapshot and permission/empty states.

1. Log in as `company_admin`/`fleet_manager`/`viewer` → open the Tracking tab → confirm the map renders (not blank/grey — if it is on Android, check the maps API key first) centered on your fleet, with a marker per vehicle that has a location.
2. Confirm the top-left chip shows "Connecting…" then "Live" shortly after — this confirms the `/gps` socket authenticated and joined your company's room.
3. Tap a vehicle marker → confirm the bottom card shows registration/make/model, speed (may be "—" until a live update arrives), fuel level (from the dashboard snapshot, should be populated if that vehicle has reported fuel telemetry), and an "Updated" time. Confirm engine status is *not* shown anywhere (no endpoint exposes it yet — see "Known items").
4. If you can trigger a telemetry write (e.g. via the backend's ingestion endpoint/test script) while the screen is open, confirm the marker moves and the bottom card's speed/updated time refresh without any manual action.
5. Tap the geofence toggle icon (top-right) → confirm any active geofences for your company render as circles/polygons on the map, and toggling again hides them.
6. From a vehicle's bottom card, tap "View Route History" → confirm a full-screen map opens with a polyline of that vehicle's recent positions. Switch the time range (1h/6h/24h/7d) → confirm it refetches. Use Play → confirm a marker animates along the route with the point counter and timestamp advancing; Pause/Previous/Next should also work. Close it → confirm you're back on the live map, not navigated away from Tracking entirely.
7. Switch to the Dashboard tab, wait a few seconds, then switch back to Tracking → confirm the socket reconnects cleanly (chip goes Connecting → Live again) rather than showing a stale "Live" state or erroring.
8. Log in as `super_admin` → open Tracking → confirm you see the "select a company" prompt (no vehicles/map data) until you pick one via the picker shown on the map, then confirm it loads that company's fleet only.
9. Log in as `driver` → open Tracking → confirm you see the "you don't have permission" message, not a crash or a stuck spinner (this role has no `gps:read` permission server-side).

## Testing Instructions (Module 10)

Requires a vehicle with fuel telemetry history (at least a few readings and ideally one refuel or drop event) to see non-empty sections; a vehicle with no fuel data at all is also worth checking (should show clean empty states, not errors).

1. Open Fuel Monitoring → confirm it shows the same active-vehicle picker style as Vehicle Management (search works) → tap a vehicle.
2. Confirm "Current Fuel Level" shows a percentage and liters, or a clean "no reading yet" message if that vehicle has none (not an error).
3. Switch the time range (24h/7d/30d) at the top → confirm the History chart, Consumption Summary, and Refuel/Drop Events all refetch together for the new range.
4. Confirm the History chart renders a 0–100% line chart of fuel level over time, and shows an empty message (not a broken/blank chart) if there are no readings in range.
5. Confirm Consumption Summary shows consumed liters, refueled %, start→end level, and either a L/100km efficiency figure or "no odometer data" — never a blank/undefined value.
6. Confirm Refuel/Drop Events lists recent events with a green "refuel" or red "drop" badge and the correct sign/magnitude of the percent change.
7. Confirm Theft Alerts (if any exist for this vehicle) show severity + status badges and a "manage from Alerts" hint, with no acknowledge/resolve buttons — this section is intentionally read-only here.
8. Log in as `super_admin` without a company selected → open Fuel Monitoring → confirm the same "select a company first" prompt as other modules, not an empty picker.

## Testing Instructions (Module 11)

Requires at least one completed trip (with `endTime` set) and, ideally, one vehicle currently `in_progress` on a trip to check both states.

1. Open Trips → confirm the list shows vehicle registration, driver name (or "No driver"), status badge, and — for completed trips only — distance/duration.
2. Filter by Status = Completed and In Progress separately → confirm each shows the right subset. Tap "All vehicles" → pick a specific vehicle → confirm the list narrows to just that vehicle's trips, then tap "Clear" → confirm it resets.
3. Open a completed trip → confirm start/end time, duration, distance, avg/max speed, and odometer start→end all show real values (or "—" if genuinely absent, never blank/undefined text).
4. On that same completed trip, confirm "Fuel Used" shows a liters figure (or "No fuel data for this trip" if that vehicle has no fuel telemetry in the trip's window) — not a permanent loading spinner.
5. Open an in-progress trip (if you have one) → confirm "Ended" shows "Still in progress", duration/distance/fuel show reasonable placeholders, not errors, and Fuel Used specifically shows "Available once the trip completes".
6. Tap "View Route" on a completed trip → confirm the playback screen opens **without** the adjustable time-range menu (unlike Tracking's route history) and shows the route for exactly that trip's start–end window. Play/Pause/Step should work the same as Module 9.
7. Log in as `driver` → open Trips → confirm the vehicle filter button is hidden (not just disabled) and the list only ever shows that driver's own trips, even without applying any filter.
8. Log in as `viewer` → confirm Trips is visible in the drawer/tabs and works read-only (no action buttons anywhere on these screens — trips are fully auto-detected, there's nothing to create or edit).

## Testing Instructions (Module 12)

Requires at least one alert of each type if possible (a theft alert is the most important to have, to test the dual-status-system behavior) — trigger via fuel-drop telemetry, a geofence crossing, or a maintenance schedule going overdue, whichever is easiest in your setup.

1. Open the Alerts tab → confirm the header shows a single hamburger + "Alerts" title (no doubled header — the `SELF_MANAGED_HEADER_TABS` case). Confirm unread alerts are visually distinguished (colored border) from read/dismissed ones.
2. Search by a word from an alert's title/message → confirm it filters. Combine with Type, Severity, and Status filters → confirm they all apply together.
3. As `company_admin` or `fleet_manager`, tap "Mark all as read" → confirm every unread alert in the list updates to "read" after it refetches. As `driver` or `viewer`, confirm this button is absent entirely.
4. Open a non-theft alert (geofence or maintenance) → confirm the title/message display, plus a "Source Details" style section with the right fields for that type (event type + time for geofence; due odometer/date for maintenance) — and confirm there's no "Theft Investigation" section on these.
5. Open a theft-type alert with status "open" → confirm both the generic Alert actions (Mark Read/Dismiss) **and** the separate Theft Investigation section (Acknowledge / Mark Resolved / Mark False Positive) appear, backed by two independently-tracked statuses.
6. Tap "Acknowledge" → confirm the Theft Investigation status badge updates immediately and the button row now only offers "Mark Resolved" / "Mark False Positive" (not "Acknowledge" again — matches the backend's one-way state machine). Add resolution notes and tap "Mark Resolved" → confirm the notes appear read-only afterward and no action buttons remain.
7. Separately, dismiss the generic alert (unrelated to the theft investigation status) → confirm dismissing doesn't affect the Theft Investigation section, and once dismissed, the "Mark as Read/Unread" and "Dismiss" buttons disappear (dismissed is terminal on that side too).
8. Log in as `driver` or `viewer` → open a theft alert → confirm the Theft Investigation section shows the current status but no action buttons (no `theftAlert:manage`/`alert:manage` permission), and the generic Mark Read/Dismiss buttons are similarly absent.

## Testing Instructions (Module 13)

Requires at least one vehicle to test "specific vehicles" mode.

1. Log in as `viewer` → confirm "Geofences" is now visible in the drawer (this was a bug fix this module — it was previously hidden for `viewer` even though the backend allows read access).
2. As `company_admin`/`fleet_manager`, open Geofences → confirm the list shows name, type badge, status badge, and an "applies to" summary. Search by name and filter by Type/Status → confirm both work.
3. Tap the FAB → set Type to "Circle" → tap the map to place a center (confirm a marker appears) → enter a radius → confirm a shaded circle preview appears on the map matching the radius. Try submitting with no center placed → confirm a clear validation message, not a raw API error.
4. Start a new geofence, set Type to "Polygon" → tap 3+ points on the map → confirm each tap adds a numbered marker and the shape preview updates (a line for 2 points, a filled polygon for 3+). Use "Undo last point" and "Clear" → confirm both work as expected. Try submitting with only 2 points → confirm the "at least 3 points" validation message.
5. Set "Applies To" to "Specific vehicles" → select 2+ vehicles from the dialog → confirm chips appear for each, and removing a chip (×) deselects it. Submit → confirm it saves.
6. Open that geofence's detail screen → confirm the static map preview shows the correct shape, and "Applies To" lists the actual vehicle registration numbers (not raw IDs).
7. Edit the geofence → change its name and radius (or add/remove polygon points) → save → confirm you land back on its Detail screen (not the List) with the changes reflected immediately.
8. Deactivate a geofence → confirm the status badge updates immediately and the button flips to "Reactivate Geofence". Filter the list by Status = Inactive → confirm it shows up there.
9. If this geofence has any recorded crossings, confirm "Recent Crossings" shows vehicle registration + enter/exit + timestamp per row; otherwise confirm a clean "No crossings recorded yet" message.
10. Log in as `super_admin` without a company selected → open Geofences → confirm the same "select a company first" prompt as other modules.

## Testing Instructions (Module 14)

Ideally test with a company that has some trips/fuel events/theft alerts/maintenance records/alerts in the last 30 days, so the reports aren't all zeros — though all-zero reports should still render cleanly, not error.

1. Open Reports → confirm all 6 report types are listed (Fleet Summary, Trips, Fuel, Theft & Security, Maintenance, Alerts).
2. Open Fleet Summary → confirm it loads with the default 30-day range pre-filled and shows a grid of stat tiles (no "By Vehicle" section — this is the one report that's a single flat summary, not broken down per vehicle).
3. Open Trips → confirm summary tiles (trip count, distance, duration, max speed) plus a "By Vehicle" list. Change the From/To dates → confirm it refetches for the new range. Pick a specific vehicle via the filter button → confirm the summary and "By Vehicle" list both narrow to just that vehicle.
4. Open Theft & Security → confirm "By Severity" and "By Status" show as labeled badge rows with counts (including zero-count categories, not just the ones with alerts — e.g. "low: 0" should still appear).
5. Open Maintenance → confirm it shows Completed / Total Cost / Currently Due stat tiles, a "Completed By Type" breakdown, a "By Vehicle" list, and (if any schedules are currently due) a separate "Currently Due" list with type + due date/odometer.
6. On any report with data loaded, tap "Export & Share CSV" → confirm the OS share sheet opens with a `.csv` file attached — open it in a spreadsheet app or text viewer afterward to confirm it has real header/data rows matching what's on screen, not empty or malformed.
7. Try exporting with a very tight date range that has no data → confirm the CSV still downloads (even if just headers/zero rows) rather than erroring.
8. Log in as `driver` → confirm "Reports" doesn't appear in the drawer at all (no `report:read` permission for that role).
9. Log in as `super_admin` without a company selected → open Reports → any report → confirm the "select a company first" prompt, not a 400-driven crash.

## Testing Instructions (Module 15)

Requires a role that actually receives notifications — per the backend, only users with `alert:manage` (`company_admin`, `fleet_manager`, `super_admin`) get fanned-out notifications when an alert fires; `driver`/`viewer` will legitimately see an empty (or near-empty) list, which is correct behavior, not a bug.

1. Log in as `company_admin` or `fleet_manager` → confirm the Notifications drawer item shows an unread-count badge if you have unread notifications, and it disappears once the count is 0.
2. Open Notifications → confirm each row shows the underlying alert's title/message/severity, plus the notification's own channel (email/in_app) and status (pending/sent/failed) badges — these are two different things (the alert's severity vs. the notification delivery's status), don't confuse them.
3. Filter by Channel, Status, and Read/Unread together → confirm they combine correctly. Scroll to trigger "load more" if you have 20+.
4. Tap an unread notification → confirm it visually stops being marked unread (border style changes) and you're navigated to that alert's detail screen in the Alerts tab — this is the cross-navigator jump flagged above, worth confirming it actually lands on the right alert and that the bottom tab bar still shows Alerts as active afterward, not a broken navigation state.
5. Tap "Mark all as read" → confirm the unread badge count drops to 0 and the drawer badge disappears.
6. With the app open and a notification-triggering event happening server-side (e.g. a new theft alert fires for your company), confirm: (a) the drawer badge count increases without any manual refresh, and (b) if you granted notification permission when prompted, a native OS notification banner appears. If you deny/skip the permission prompt, confirm the in-app badge/list still update normally — only the native banner should be missing.
7. Fully close the app, then trigger a notification-worthy event server-side, then reopen the app → confirm there's **no** native notification banner for it (this is the expected limitation — no real push exists), but the in-app list/badge correctly reflect it once you're back in the app and it refetches.
8. Log in as `driver` or `viewer` → confirm Notifications is still reachable (no permission gate on this resource) but likely shows an empty list with a clean "No notifications yet" message (not an error) — and confirm the "Mark all as read" button is simply absent (it only renders when `unreadCount > 0`), not present-but-broken.

## Testing Instructions (Module 16)

Ideally test with one `company_admin` whose account **already has** a company (from earlier module testing) and, if possible, a fresh `company_admin` registration that doesn't yet — the "create company" path has never been exercised until this module.

1. Open Profile → confirm it shows your name, email, phone (or "Not set"), role, and last login.
2. Tap "Edit Profile" → change name and/or phone → save → confirm you land back on Profile with the new values immediately visible (no refetch/reload needed — this checks `updateCurrentUser` is wired correctly). Confirm email is shown but disabled/uneditable on this form.
3. Tap "Change Password" → submit with an incorrect current password → confirm the backend's "incorrect password" error surfaces in the form. Then submit correctly (with a valid new password meeting the letter+number+8-char rule) → confirm the app immediately signs you out back to Login with a "Password changed successfully" message (not "session expired"). Log back in with the **new** password to confirm it actually took effect.
4. As a `company_admin` **without** a company yet (or a fresh registration): open Profile → confirm the button reads "Create Company" (not "Company Details") → tap it → fill in the required Name + Email → submit → confirm you land back on Profile and the button now reads "Company Details" instead.
5. Immediately after that, try something that previously required a company (e.g. open Vehicles and add one) → confirm it now works instead of hitting a "you must create your company first" error — this is the real end-to-end proof the create-company flow actually unblocks the rest of the app.
6. As a `company_admin` **with** an existing company: open Company Details → confirm all fields show real data (name/email/phone/registration number/industry/address) and a Subscription line with plan + active status, all read-only initially. Tap "Edit Company" → change the phone number → "Save Changes" → confirm the updated value persists and you're back in view mode (not stuck in an edit state).
7. Tap "Edit Company" again, then "Cancel" without saving → confirm any typed changes are discarded and the original values are still shown (checks the `reset()` on cancel).
8. Log in as `fleet_manager` (with a company) → open Company Details → confirm all fields are visible but there's no "Edit Company" button anywhere (view-only, matches their `company:read`-without-`update` permission).
9. Log in as `driver` or `viewer` → open Profile → confirm there's no "Company Details"/"Create Company" button at all, and no license/driver-specific info is shown (see "Known items" — this is a real backend gap, not a bug to chase).

## Testing Instructions (Module 17)

Test with any role for the client-preference checks (1–5); the Detection Thresholds form (6–8) needs `company_admin` or `super_admin`.

1. Open Settings → change the theme between Light / Dark / System → confirm the whole app (not just this screen) re-renders in the new scheme immediately, no restart needed. Set it to System, then toggle your device's OS-level light/dark mode → confirm the app follows it live.
2. Switch Units from Metric to Imperial → navigate to Dashboard, a Vehicle's detail screen, a Fuel vehicle detail screen, Tracking (tap a vehicle marker), a completed Trip's detail screen, and a Report (Fleet Summary or Trips) → confirm every distance/speed/volume/efficiency figure across all of these now shows in mi/mph/gal and the unit suffix is baked into the text (no screen still shows a bare "km"/"L" label). Switch back to Metric → confirm they all revert together.
3. While on Dashboard with Imperial selected, confirm the distance trend chart's axis/section title reads "Distance (mi)" and the plotted values are the converted numbers, not raw km.
4. Confirm `AddVehicleScreen`/`EditVehicleScreen`'s odometer and tank-capacity inputs, and the Geofence radius input on Add/Edit Geofence, stay in plain km/L regardless of the Units setting (these are intentionally not converted — see "Known items").
5. Toggle "Push Notification Banner" off → trigger a notification-worthy event server-side (or via another test session) → confirm no native OS banner appears, but the in-app Notifications list and drawer badge still update normally. Toggle it back on → confirm the banner returns for the next event.
6. Log in as `company_admin` or `super_admin` (with a company selected via the picker if `super_admin`) → open Settings → confirm a "Detection Thresholds" section appears below the client preferences, pre-filled with the company's real current values (cross-check against `GET /settings` or MongoDB if unsure). Change one value within its valid range and save → confirm success and that the new value persists on next screen open.
7. Try saving a value outside the backend's allowed range (e.g. a negative percentage) → confirm a clear validation message appears in the form, not a raw 400 error.
8. Log in as `fleet_manager`, `driver`, or `viewer` → open Settings → confirm the Detection Thresholds section is entirely absent (no `setting:manage`/`setting:read` permission), while the client preferences above it remain fully visible and usable.

## Module 17 Summary

**Built**: `src/utils/units.js` (pure km/mi, L/gal, km/h↔mph, L/100km↔MPG formatters) and `src/hooks/useUnits.js` (binds them to the stored preference); a client-only `settingsSlice.js` (theme/units/notification-banner toggle, persisted to Secure Store, bootstrapped alongside the auth session); `SettingsScreen` combining those client preferences with a company-scoped, permission-gated Detection Thresholds form backed by the real `/settings` endpoint; an `App.js` restructure (`ThemedApp` inside `ReduxProvider`) so the theme preference can actually drive the Paper theme; and a full retrofit of all 10 previously-built screens that displayed raw km/L/km-h text (Dashboard, Fuel Vehicle Detail, Tracking, Route Playback, Trip Detail, Trip List, Vehicle Detail, Geofence Detail, Report Detail, Alert Detail) to route through the new formatters.

**Verification**: `npx expo export --platform android` bundled cleanly (2023 modules, no errors); `npx expo-doctor` passed 20/20 checks.

**Notable decisions**: unit conversion is display-only — all data-entry forms (vehicle odometer/tank capacity, geofence radius) deliberately stay literal metric since the backend always stores km/liters; Language is left as an honest "coming soon" note rather than a fake toggle, since there's no i18n infrastructure; `createFeatureStack.js` was deleted now that every nav item is a real screen/stack. Full rationale for each is in the README's "Known items" section above.

Ready for Module 18: Offline Mode whenever you approve.
