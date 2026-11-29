# Rumi Frontend

Angular application for Rumi, the seismic structural monitoring platform by Kuntur Labs.

## Run with demo data

Use Node.js 24 and Angular CLI 22.3.

```sh
npm ci
npm start
```

Open http://localhost:4200. Expand **Demo access** on the sign-in screen, choose an account, and submit. The building administrator can switch between Miraflores and San Isidro. The resident account with a building can review alerts, the evacuation plan, the post-earthquake checklist and damage reports. Both platform demo accounts have the platform role.

To test onboarding, sign in as the building administrator and create a link in **Residents and invitations**. Copy it, sign out, then open the link in the same browser profile and on the same origin. Register a new resident or use **Resident without a building**, sign in and accept the invitation. Rumi removes the fragment from the address bar and refreshes the resident's session claims before opening the building portal. Demo building assignments and operational records are saved in browser storage so the link can be used in another tab. Newly registered mock credentials are held in memory for the current app instance.

The demo also supports a simulated checkout, checklist submission, plan editing, damage reporting and a time-limited read-only support session with an audit log.

## Run against the gateway

Start the backend from its deployment directory with the documented local environment.

```sh
cd rumi-backend/deploy
docker compose up -d
```

Then start the Angular frontend on port 4200 from the frontend repository.

```sh
npm ci
npm start -- --configuration gateway
```

`npm run start:api` is equivalent. Plain `npm start` continues to use the demo configuration. The frontend reaches the application services through `/api/v1`, proxied to `http://localhost:8080`. In production, serve the SPA with an `index.html` fallback and route `/api/v1` to the gateway on the same origin. The production bundles exclude the demo adapters and accounts.

For local recovery mail, use Mailpit at http://127.0.0.1:8025. The backend reset URL is `http://localhost:4200/reset-password` with the token in the fragment. Set `PASSWORD_RESET_BASE_URL`, `INVITATION_BASE_URL` and `ALERT_APP_URL` to the frontend host for other environments. `/invitacion` is accepted as an alias for `/invitation`.

### Screens and contracts

All application endpoints below are relative to `/api/v1`.

| Screen                          | Gateway routes used                                                                                                                                                                                                          | Demo functionality                                        |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Sign-in, registration, recovery | `POST /authentication/sign-in`, `/authentication/sign-up`, `/authentication/resident-sign-up`, `/authentication/forgot-password`, `/authentication/reset-password` and `/users/me/token`                                     | Demo accounts for all roles                               |
| Building and sensors            | `GET /buildings/{id}`, `POST /buildings`, `GET/POST /buildings/{id}/sensors`, `PATCH /sensors/{id}/status`, `GET /thresholds`, `PUT /thresholds/{sensorId}`                                                                  | Natural frequency and drift on the overview               |
| Invitations                     | `GET/POST /invitations`, `POST /invitations/accept`, `POST /users/me/token`                                                                                                                                                  | Simulated memberships and invitation history              |
| Alerts and alert links          | `GET /alerts`, `GET /alerts/{id}`, `PATCH /alerts/{id}/acknowledge`, `PATCH /alerts/{id}/resolve`                                                                                                                            | Sample alerts                                             |
| Earthquakes                     | `GET /seismic-events/recent?limit=20`. The adapter also implements `GET /seismic-events/latest`.                                                                                                                             | Sample catalog                                            |
| Evacuation and checklist        | `GET /evacuation-plans`, `GET /checklists/templates/current`, `POST /checklists/responses`                                                                                                                                   | Plan editing and checklist results                        |
| Inspections and damage          | `GET/POST /inspections`, `PATCH /inspections/{id}/start`, `PATCH /inspections/{id}/complete`, `GET /damage-reports/board`, `PATCH /damage-reports/{id}/review`. `POST /damage-reports` requires an uploaded photo reference. | Upload and submission of a photo from the resident screen |
| Billing                         | `GET /subscriptions/plans`, `POST /subscriptions`, `GET /subscriptions/{id}`, `GET /subscriptions/{id}/payments`                                                                                                             | Checkout and payment simulation                           |
| Notification preferences        | `POST /device-tokens` after the user grants permission and FCM creates a Web token                                                                                                                                           | Browser permission prompt                                 |
| Platform                        | Pending contract                                                                                                                                                                                                             | Operations, auditing and time-limited support             |

The source of truth is each service’s `docs/openapi.json` on its `develop` branch. The provisional contracts and affected screens are listed in [backend-gaps.md](docs/backend-gaps.md).

## Architecture

- `src/app/core/` contains session handling, interceptors, guards, runtime provider configuration and localization.
- `src/app/contexts/` owns domain models, application ports, HTTP and mock adapters, and reusable presentation components.
- `src/app/shared/` contains shared design tokens and UI. `src/app/shells/` composes the role layouts and routes. Frontend guards guide navigation and the gateway enforces authorization.
- JWT access tokens live in memory with `sessionStorage` as a same-tab fallback. A script running on the origin could read this storage. Keep token lifetimes short and prevent XSS.
- Invitation tokens are held in memory during registration and sign-in. The copied link uses a fragment, which is removed when the invitation screen opens. Persisted demo records contain only a hash of the invitation token.
- Chart.js is called directly by the trend component, which also offers a data table. The seismic page can load a Leaflet map with OpenStreetMap attribution on request.

## Routes

| Access                 | Routes                                                                                                                                                                                                                                                                 |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public                 | `/`, `/login`, `/register`, `/register/resident`, `/forgot-password`, `/reset-password`, `/invitation`, `/invitacion`, `/alerts/:alertId`, `/offline`, `/403`, `/404`                                                                                                  |
| Building administrator | `/building`, `/building/new`, `/building/profile`, `/building/:buildingId/billing/result`. Under `/building/:buildingId`, the overview plus `alerts`, `alerts/:alertId`, `invitations`, `billing`, `settings`, `evacuation`, `checklist`, `seismic` and `maintenance`. |
| Resident               | `/resident`, `/resident/profile`. Under `/resident/:buildingId`, the overview plus `profile`, `alerts`, `alerts/:alertId`, `checklist`, `evacuation`, `report` and `seismic`.                                                                                          |
| Platform administrator | `/platform`, `/platform/buildings`, `/platform/users`, `/platform/subscriptions`, `/platform/audit` and `/platform/support`.                                                                                                                                           |

The root redirects according to the session. Building and resident roots open the first assigned building or show an onboarding state. An unassigned building ID leads to 403. The landing can pass `?plan=MONTHLY` or `?plan=ANNUAL` to `/login` or `/register`. The selected plan follows the administrator through building registration and is highlighted in billing.

## Localization

Edit both dictionaries in `src/app/core/i18n/locales/`. For a new language, register its Angular locale data, extend the supported language type and dictionary loaders in `Languages`, and add an option to `LanguageSwitch`. Translate visible strings, accessible labels and page titles. Service-provided alert messages are displayed verbatim. Times are shown in Lima time, and currency values use PEN.

## Quality and Gitflow

```sh
npm test -- --watch=false
npm run lint
npm run format:check
npm run build
```

Start `feature/*` branches from `develop` and open pull requests against it. `main` tracks releases. Use Conventional Commits in English.
