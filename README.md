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

```sh
npm run start:api
```

The Angular proxy sends `/api/v1` to `http://localhost:8080`. In production, serve the SPA and route `/api/v1` to the gateway on the same origin. Configure the host to fall back to `index.html` for client-side routes. The development configuration selects the mock providers. The production configuration bundles only the HTTP and pending adapters.

| Integration                 | Current behavior                                                                                                                                                                                                                                          |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IAM, building, notification | Sign-in, registration, token refresh, building and sensor operations, invitations, alert status and thresholds use the documented routes.                                                                                                                 |
| Seismic and monitoring      | The seismic adapter reads the published catalog. Code, depth and sync time appear only when provided. Natural frequency and drift remain demo data until the monitoring contract exposes them.                                                            |
| Billing                     | Plans and payments for a known subscription use the billing API. The frontend retains the created subscription ID in the current tab because the API lacks lookup by building. Checkout Pro requires a gateway endpoint for Mercado Pago preferences.     |
| Safety and maintenance      | The API provides plan reading, checklist templates and submissions, and inspection and damage report operations. Plan editing and checklist results are available in the demo. Sending a damage report with a photo requires a presigned upload endpoint. |
| Platform and push           | Platform operations and audited support use a separate demo adapter until the backend provides the role and endpoints. Browser permission is available. Push delivery requires FCM and a token registration endpoint.                                     |

The contracts are in the `docs/openapi.json` files of the microservice repositories on `develop`.

## Architecture

- `src/app/core/` contains session handling, interceptors, guards, runtime provider configuration and localization.
- `src/app/contexts/` owns domain models, application ports, HTTP and mock adapters, and reusable presentation components.
- `src/app/shared/` contains shared design tokens and UI. `src/app/shells/` composes the role layouts and routes. Frontend guards guide navigation and the gateway enforces authorization.
- JWT access tokens live in memory with `sessionStorage` as a same-tab fallback. A script running on the origin could read this storage. Keep token lifetimes short and prevent XSS.
- Invitation tokens are held in memory during registration and sign-in. The copied link uses a fragment, which is removed when the invitation screen opens. Persisted demo records contain only a hash of the invitation token.
- Chart.js is called directly by the trend component, which also offers a data table. The seismic page can load a Leaflet map with OpenStreetMap attribution on request.

## Routes

| Access                 | Routes                                                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Public                 | `/`, `/login`, `/register`, `/register/resident`, `/forgot-password`, `/reset-password`, `/invitation`, `/offline`, `/403`, `/404`                                                                                 |
| Building administrator | `/building`, `/building/new`, `/building/billing/result`. Under `/building/:buildingId`, the overview plus `alerts`, `invitations`, `billing`, `settings`, `evacuation`, `checklist`, `seismic` and `maintenance`. |
| Resident               | `/resident`, `/resident/profile`. Under `/resident/:buildingId`, the overview plus `profile`, `alerts`, `checklist`, `evacuation`, `report` and `seismic`.                                                         |
| Platform administrator | `/platform`, `/platform/buildings`, `/platform/users`, `/platform/subscriptions`, `/platform/audit` and `/platform/support`.                                                                                       |

The root redirects according to the session. Building and resident roots open the first assigned building or show an onboarding state. An unassigned building ID leads to 403.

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
