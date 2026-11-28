# Rumi Frontend

Angular web app for Rumi, the seismic structural monitoring platform by Kuntur Labs.

## Start the app

Requires a Node.js version supported by Angular 22. The workspace was verified with Node.js 24.21 and Angular CLI 22.3.0.

```sh
npm ci
npm start
```

Open http://localhost:4200. Open **Demo access** on the sign-in screen, select a role, and submit the form. An administrator can switch between two sample buildings. The resident without a building can open the invitation placeholder. Demo accounts and password changes are kept in the mock adapter for the lifetime of the app. The active session can survive a reload in the same tab.

```sh
npm run start:api
npm test -- --watch=false
npm run lint
npm run format:check
npm run build
```

`start:api` uses the Http IAM adapter and proxies `/api/v1` to the gateway at `http://localhost:8080`. Production serves the SPA and expects the same-origin `/api/v1` gateway route. Configure the SPA host to fall back to `index.html` for client-side routes. The Angular development configuration replaces both the environment and provider wiring. The deployment build resolves the Http providers without importing the mock adapter or demo credentials.

The Http adapter follows [the IAM OpenAPI contract](https://github.com/upc-pre-202610-1asi0657-grupo4-Rumi/rumi-iam-service/blob/develop/docs/openapi.json). The contract currently documents administrator and resident accounts. Platform sign-in is available in the demo. Building registration, operational screens, and invitation acceptance belong to later phases.

## Architecture

- `src/app/core/` owns the session, HTTP interceptors, guards, provider configuration, and localization.
- `src/app/contexts/` owns each bounded context. IAM uses domain, application, infrastructure, and presentation layers. The remaining contexts are reserved for their feature phases.
- `src/app/shared/` contains reusable UI elements. `src/app/shells/` composes the public and role layouts and routes. Guards control navigation, while the gateway and services enforce authorization.
- JWT access tokens stay in memory with `sessionStorage` as a same-tab fallback. They are cleared on sign-out, expiry on access, and an unauthorized response for the active session. Browser storage is readable by scripts running in the origin, so this design relies on preventing XSS and the server's token lifetime and revocation.

## Routes

| Access                 | Routes                                                                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Public                 | `/`, `/login`, `/register`, `/register/resident`, `/forgot-password`, `/reset-password`, `/invitation`, `/offline`, `/403`, `/404` |
| Administrator          | `/building`, `/building/:buildingId`                                                                                               |
| Resident               | `/resident`, `/resident/:buildingId`                                                                                               |
| Platform administrator | `/platform`                                                                                                                        |

The root redirects according to the current session. Building and resident roots use the first assigned building when present. An unassigned building ID leads to 403.

## Translations

Edit both dictionaries in `src/app/core/i18n/locales/`. To add a language, register its Angular locale data, add the JSON dictionary and language type to `Languages`, and add an option to `LanguageSwitch`. Use translation keys for visible strings, accessible labels, and route titles. Ngx-translate updates the interface without reloading. Reactive Forms and Angular Material handle field validation and accessible interaction. Chart.js will be used directly inside the trend chart component when monitoring is implemented.

## Gitflow

- `main` tracks releases and `develop` integrates completed work.
- Create `feature/*` branches from `develop` and merge them through reviewed pull requests.
- Use Conventional Commits in English.
