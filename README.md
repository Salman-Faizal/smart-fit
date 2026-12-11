# Smart Fit

**Personalized menswear shopping, backed by retail insights.**

A full-stack fashion e-commerce app with a customer storefront and an admin workspace. Shoppers get a style quiz and personalized recommendations; admins get analytics, order management, reports, and inventory forecasting.

[Live Demo](#live-demo) · [Screenshots](#screenshots) · [Features](#features) · [Getting Started](#getting-started)

## Live Demo

**Live site:** https://smart-fit-alpha.vercel.app

Customers and admins share the same entry point: the [sign-in page](https://smart-fit-alpha.vercel.app/signin). After signing in, you land in the storefront or the admin workspace depending on your account's role.

**As a customer**, [register](https://smart-fit-alpha.vercel.app/register) with your own email. A real verification code is sent to it, so use an address you can access.

**As an admin**, sign in with the demo account:

| Demo admin | |
| --- | --- |
| Email | `demo-admin@smartfit.dev` |
| Password | `hDedD_MJB_V@Bn70` |

- The demo admin is **read-only**: explore everything, but changes are blocked.
- Customer personal details (names, emails, phone numbers, addresses, payment slips) are **masked** in the admin view.
- Hosted on free tiers, so the first load after idle time can take 30-60 seconds.

<details>
<summary>How demo mode works</summary>

<br>

Demo mode is enforced on the server, not just in the UI:

- The demo admin is a regular admin with an `isDemo` flag, carried in the JWT and the sign-in response.
- The `protect` middleware rejects every non-`GET` request from a demo user with a `403`.
- Responses to demo users pass through a sanitizer (`server/middleware/demoMode.js`) that masks emails and names and strips phone numbers, addresses, and payment-slip details.
- The admin layout shows a banner whenever a demo account is signed in.

</details>

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/storefront.png" alt="Customer storefront"><br><sub>Storefront</sub></td>
    <td align="center"><img src="docs/screenshots/style-quiz.png" alt="Style quiz"><br><sub>Style quiz</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/admin-dashboard.png" alt="Admin dashboard"><br><sub>Admin dashboard</sub></td>
    <td align="center"><img src="docs/screenshots/inventory-forecast.png" alt="Inventory forecasting"><br><sub>Inventory forecasting</sub></td>
  </tr>
</table>

## Features

**Storefront**

- Trending, new-arrival, and infinite-scroll discovery feeds, plus search suggestions
- Style quiz and personalized recommendations
- Wishlist, cart, and checkout via Stripe or bank-transfer payment slip
- Profiles, saved addresses, order history, and email notifications

**Admin workspace**

- Dashboard with revenue, conversion, category, and low-stock insights
- Product, category, order, and customer management, including manual payment review
- Business reports and inventory forecasting with stockout dates and restock suggestions

## How the Recommendations Work

Everything is plain server-side JavaScript. There is no trained ML model or external LLM.

| Feature | Approach |
| --- | --- |
| Personalized picks | Weighted interactions, category preference, price proximity, trending score, recency |
| Customers Also Viewed | Co-view activity with wishlist/purchase boosts and category fallbacks |
| Style quiz | Filtering and weighted matching on quiz answers |
| Discovery feed | Mix of personalized, unfamiliar-category, trending, and new items |
| Inventory forecast | Average daily sales (30-day window, 90-day fallback), stockout estimates, 14-day projection |

Trending products are the fallback when a customer has too little activity for personalization.

## Tech Stack

| | |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS, Recharts, jsPDF |
| Backend | Node.js, Express 5, MongoDB with Mongoose, node-cron |
| Auth and security | JWT, bcryptjs, role-based access, helmet, rate limiting, OTP attempt limits |
| Services | Cloudinary (uploads), Stripe (payments), Brevo API and Nodemailer (email) |

## Getting Started

**Requirements:** Node.js 22.12+, MongoDB (local or Atlas), and accounts for Cloudinary, Stripe (test mode), and an email option (Gmail app password locally, or Brevo).

```bash
git clone https://github.com/Salman-Faizal/smart-fit.git
cd smart-fit
npm ci --prefix server
npm ci --prefix client
```

The client and server have separate dependencies and no root-level scripts.

**1. Configure the backend.** Copy `server/.env.example` to `server/.env` and fill it in (see [environment variables](#environment-variables)).

**2. Configure the frontend.** Create `client/.env.local`:

```
VITE_API_BASE_URL=http://localhost:3000
```

Use the backend origin; the client adds `/api`. Without this the client defaults to the hosted backend.

**3. Run both apps** in separate terminals:

```bash
cd server && npm start     # http://localhost:3000
cd client && npm run dev        # http://localhost:5173
```

**4. Create an admin.** Register a customer account and verify it. Then edit the last line of `server/scripts/createAdmin.js` (name, email, password, role, `isDemo`) and run `node scripts/createAdmin.js` from `server/`. Use your own credentials and don't commit them. Set `isDemo` to `true` only for a read-only demo account. Alternatively, change an existing user's `role` to `admin` in MongoDB and sign in again.

**5. Add products** from the admin screens. There is no catalog seed. Recommendations need products, personalization needs shopping activity, and forecasts need paid orders. Helpers for synthetic data are in `server/scripts/`; review them and use a disposable database.

### Environment variables

<details>
<summary>Backend <code>server/.env</code></summary>

<br>

```bash
# Database and auth
MONGO_URI=mongodb://127.0.0.1:27017/smart-fit
JWT_SECRET=replace-with-a-long-random-secret

# URLs
PORT=3000
CLIENT_URL=http://localhost:5173
FRONTEND_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173

# Email: Gmail SMTP (used when BREVO_API_KEY is not set)
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your-gmail-app-password

# Email: Brevo HTTP API (required on hosts that block SMTP)
# BREVO_API_KEY=your-brevo-api-key
# EMAIL_FROM=your-verified-sender@example.com

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Stripe
STRIPE_SECRET_KEY=sk_test_replace_me
STRIPE_WEBHOOK_SECRET=whsec_replace_me
STRIPE_CURRENCY=usd
```

- Generate a JWT secret with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`.
- If `BREVO_API_KEY` is set, emails go through Brevo's HTTP API using `EMAIL_FROM` as the verified sender; otherwise Gmail SMTP is used.
- The email variables (`FRONTEND_URL`, `GMAIL_*`, `BREVO_API_KEY`, `EMAIL_FROM`) are not all in `.env.example`, so add them manually.
- The UI shows prices in LKR but Stripe defaults to `usd`, and no conversion is done. Make sure `STRIPE_CURRENCY` matches your stored prices.

</details>

<details>
<summary>Testing Stripe webhooks locally</summary>

<br>

With the Stripe CLI installed and signed in:

```bash
stripe listen --forward-to localhost:3000/api/payments/stripe-webhook
```

Copy the printed signing secret into `STRIPE_WEBHOOK_SECRET`, restart the backend, and keep the listener running.

</details>

### Deployment

Set `VITE_API_BASE_URL` to the deployed backend **before building the frontend**. On the backend, configure the variables above plus `NODE_ENV=production`, with `CLIENT_URL` (checkout redirects), `FRONTEND_URL` (email links), and `CORS_ORIGIN` (allowed origins). Free-tier hosts such as Render block outbound SMTP, so use `BREVO_API_KEY` and `EMAIL_FROM` there. `client/vercel.json` provides the SPA rewrite for Vercel.

## Project Structure

<details>
<summary>Show structure</summary>

<br>

| Path | Purpose |
| --- | --- |
| `client/src/pages/` | Customer and admin pages |
| `client/src/components/` | Shared layouts, product components, recommendations, style quiz |
| `client/src/context/`, `lib/`, `routes/` | Auth and wishlist state, API helpers, route guards |
| `server/routes/`, `controllers/` | API routes and request handling |
| `server/services/` | Recommendations, analytics, payments, email |
| `server/models/` | MongoDB schemas |
| `server/middleware/` | Auth, demo mode, rate limiting, uploads |
| `server/scripts/` | Admin creation and data helpers |

</details>

## Notes

- There is no automated test suite yet. The backend's `npm test` is a placeholder.
- Built as an **academic project** and my first complete MERN application. It reflects what I was learning at the time, and I'm continuing to improve it.
- Developed with assistance from **Claude Code**, particularly for the recommendation and forecasting logic, while I was building experience with these algorithms.

## Author

**[Salman Faizal](https://github.com/Salman-Faizal)**
