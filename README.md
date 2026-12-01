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

The demo also supports simulated checkout, scheduled subscription changes and cancellations, checklist submission, evacuation plan editing, damage reporting and the platform workspace with separate Admin and Support permissions.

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

`npm run start:api` is equivalent. Plain `npm start` continues to use the demo configuration. The frontend reaches the application services through `/api/v1`, proxied to `http://localhost:8080`. The production build uses real authentication. Platform sections still awaiting T10d display labeled demonstration data.

For local recovery mail, use Mailpit at http://127.0.0.1:8025. The backend reset URL is `http://localhost:4200/reset-password` with the token in the fragment. Set `PASSWORD_RESET_BASE_URL`, `INVITATION_BASE_URL` and `ALERT_APP_URL` to the frontend host for other environments. `/invitacion` is accepted as an alias for `/invitation`.

## Serve the production build

Run `npm ci` and `npm run build` from the repository root. Deploy the contents of **`dist/rumi-frontend/browser/`** at the web root. That folder contains `index.html`, the application bundles and `firebase-messaging-sw.js`.

Serve over HTTPS. Forward `/api/v1/` to the API gateway on the same origin. Serve existing static files directly and fall back to `/index.html` for SPA routes, including signed-out links and Mercado Pago return routes. Serve the Firebase service worker at `/firebase-messaging-sw.js` with the JavaScript MIME type.

Example Nginx server locations, using its standard MIME configuration and a gateway reachable at `rumi-api-gateway:8080`.

```nginx
root /srv/rumi-frontend/browser;

location /api/v1/ {
    proxy_pass http://rumi-api-gateway:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location = /firebase-messaging-sw.js {
    try_files $uri =404;
    add_header Cache-Control "no-cache";
}

location / {
    try_files $uri $uri/ /index.html;
}
```

For damage photos, configure the storage endpoint reachable by the browser and allow the frontend origin, `PUT` and the returned signed headers (including `Content-Type`) in storage CORS. Use HTTPS for the storage endpoint in production.

### Screens and contracts

All application endpoints below are relative to `/api/v1`.

| Screen                          | Gateway routes used                                                                                                                                                                                           | Demo functionality                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Sign-in, registration, recovery | `POST /authentication/sign-in`, `/authentication/sign-up`, `/authentication/resident-sign-up`, `/authentication/forgot-password`, `/authentication/reset-password` and `/users/me/token`                      | Demo accounts for all roles                                                              |
| Building and sensors            | `GET /buildings/{id}`, `POST /buildings`, `GET/POST /buildings/{id}/sensors`, `PATCH /sensors/{id}/status`, `GET /thresholds`, `PUT /thresholds/{sensorId}`                                                   | Natural frequency and drift on the overview                                              |
| Invitations                     | `GET/POST /invitations`, `POST /invitations/accept`, `POST /users/me/token`                                                                                                                                   | Simulated memberships and invitation history                                             |
| Alerts and alert links          | `GET /alerts`, `GET /alerts/{id}`, `PATCH /alerts/{id}/acknowledge`, `PATCH /alerts/{id}/resolve`                                                                                                             | Sample alerts                                                                            |
| Earthquakes                     | `GET /seismic-events/recent?limit=20`, `GET /seismic-events/latest`, and `GET /seismic-events?from&to` for both building roles.                                                                               | Sample catalog                                                                           |
| Evacuation and checklist        | `GET /evacuation-plans`, `GET /checklists/templates/current`, `GET/POST /checklists/responses`.                                                                                                               | Plan editing and checklist results                                                       |
| Inspections and damage          | `GET/POST /inspections`, `GET /damage-reports/board`, `POST /uploads/presigned`, and `POST /damage-reports` after the signed upload.                                                                          | Simulated photo upload and inspection operations                                         |
| Billing                         | `GET /subscriptions/plans`, `GET /subscriptions?buildingId={id}`, `POST /subscriptions`, `GET /subscriptions/{id}/payments`, `POST /subscriptions/{id}/checkout`, `POST /subscriptions/{id}/checkout/confirm` | Checkout and payment simulation                                                          |
| Notification preferences        | `POST /device-tokens` for Web push and `GET/PUT/DELETE /users/me/alert-phone` for emergency SMS consent                                                                                                       | Browser permission prompt and simulated SMS consent                                      |
| Platform                        | IAM user and support administration, audit, and `POST /platform/communications/email`, `POST /platform/communications/sms/preview`, and `POST /platform/communications/sms`                                   | Directory, subscriptions, buildings, audit, communications and expiring support accounts |

The source of truth is each service’s `docs/openapi.json` on its `develop` branch. The provisional contracts and affected screens are listed in [backend-gaps.md](docs/backend-gaps.md).

### Verify Mercado Pago Checkout Pro

Set `PAYMENTS_PROVIDER=mercadopago` and `MERCADOPAGO_CHECKOUT_URL=sandbox` in the backend environment. Put the seller’s sandbox token in the private Compose environment. Set `FRONTEND_BASE_URL` to the exact frontend origin used for the test.

1. Run `npm run start:api` and open Rumi in an incognito window. Register an administrator, add a building and choose the annual plan.
2. Review the return instructions in Rumi and continue to the hosted Mercado Pago checkout. Use the sandbox buyer flow and the APRO scenario from the [Mercado Pago test purchase guide](https://www.mercadopago.com.pe/developers/es/docs/checkout-pro-preferences/integration-test/test-purchases).
3. On localhost, select **Volver al sitio** in Mercado Pago. Rumi looks up the subscription by building, including when the return is opened in another tab after signing in. Rumi sends only `payment_id` to the confirmation endpoint and displays the returned subscription status, plan and expiry.
4. With a pending payment, select **Verificar de nuevo**. A rejected payment offers another checkout. Opening the return route without a payment ID shows the current subscription and offers another checkout when available.

For an active subscription, **Renew with Mercado Pago** opens checkout for the current plan. Choose a different plan after the paid period ends. The **Change plan** and **Cancel subscription** actions are available in demo mode while their API contracts are pending. The confirmation and subscription summary show the date through which the current plan stays active.

### Verify FCM delivery

1. Configure Notification with `PUSH_PROVIDER=fcm` and the service account for the same Firebase project as the Web client. Keep it outside the frontend and version control. Follow [the backend deployment guide](https://github.com/upc-pre-202610-1asi0657-grupo4-Rumi/rumi-backend/blob/develop/deploy/README.md#alertas-push-firebase-cloud-messaging).
2. Sign in as a building member and open **My profile → Enable notifications** in a browser that supports push. Register each browser you want to test. Registration links the device to the user. Send alerts after the user joins the building.
3. Generate a new **CRITICAL** alert for that building in the local stack. The backend [push test procedure](https://github.com/upc-pre-202610-1asi0657-grupo4-Rumi/rumi-backend/blob/develop/deploy/scripts/e2e-push-alert.sh) shows how to publish a test risk event. Use the FCM provider for the real delivery check.
4. With Rumi focused, verify the toast displays the received title and body and its live region announces CRITICAL alerts assertively. With Rumi in the background, generate a second alert and click the browser notification. It should open or focus Rumi at `/alerts/:alertId`, including on localhost.

With Compose using the FCM provider, a Chrome resident session registered a device and received real CRITICAL alerts in the foreground and background. The in-app action opened the alert. A simulated click event on the actual background notification verified navigation through `/alerts/:alertId`. The native Windows notification click was not observed.

### Verify emergency SMS consent through IAM

1. Run `npm run start:api` and sign in as a building administrator or resident. Open **My profile → Emergency SMS**.
2. Enter a Peruvian mobile number in international format (`+519XXXXXXXX`) and explicitly check the consent box. Saving sends `PUT /api/v1/users/me/alert-phone` with `phone`, `smsConsent: true` and `consentVersion: "sms-emergencia-v1"`.
3. Reload and verify that only the masked number is displayed. IAM returns the masked number on `GET`, or `404` if the user has no consent on file.
4. Select **Withdraw consent** and confirm. IAM deletes the number with `DELETE` and responds `204`. Reload to verify the number is gone.

SMS applies only to **CRITICAL** alerts. The demo stores only a masked value and sends no SMS.

## Architecture

- `src/app/core/` contains session handling, interceptors, guards, runtime provider configuration and localization.
- `src/app/contexts/` owns domain models, application ports, HTTP and mock adapters, and reusable presentation components.
- `src/app/shared/` contains shared design tokens and UI. `src/app/shells/` composes the role layouts and routes. Frontend guards guide navigation and the gateway enforces authorization.
- JWT access tokens live in memory with `sessionStorage` as a same-tab fallback. A script running on the origin could read this storage. Keep token lifetimes short and prevent XSS.
- Invitation tokens are held in memory during registration and sign-in. The copied link uses a fragment, which is removed when the invitation screen opens. Persisted demo records contain only a hash of the invitation token.
- Chart.js is called directly by the trend component, which also offers a data table. The seismic page displays the latest 20 IGP reports and links its list to a Leaflet map with OpenStreetMap attribution. Date filters use America/Lima. Both building roles query stored history in API mode. The resident demo filters the fixture locally. The demo uses the 20 reports in the seismic service’s IGP fixture.

## Routes

| Access                      | Routes                                                                                                                                                                                                                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public                      | `/`, `/login`, `/register`, `/register/resident`, `/forgot-password`, `/reset-password`, `/invitation`, `/invitacion`, `/alerts/:alertId`, `/offline`, `/403`, `/404`                                                                                                  |
| Building administrator      | `/building`, `/building/new`, `/building/profile`, `/building/:buildingId/billing/result`. Under `/building/:buildingId`, the overview plus `alerts`, `alerts/:alertId`, `invitations`, `billing`, `settings`, `evacuation`, `checklist`, `seismic` and `maintenance`. |
| Resident                    | `/resident`, `/resident/profile`. Under `/resident/:buildingId`, the overview plus `profile`, `alerts`, `alerts/:alertId`, `checklist`, `evacuation`, `report` and `seismic`.                                                                                          |
| Rumi Admin and Rumi Support | `/platform`, `/platform/users`, `/platform/subscriptions`, `/platform/buildings`, `/platform/audit`, `/platform/communications` and `/platform/support`.                                                                                                               |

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
