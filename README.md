# Flexi CRM

A CRM for running an IT agency: leads and clients, online quotations, invoices and payments,
recurring maintenance plans, a client-facing update log and portal, and automatic follow-up emails.

## Features

- **Brands (workspaces)**: one group company, many brands (e.g. Flexo Host, Flex Software). Each brand has its own logo, colour, contact details, invoice/quotation numbering, payment instructions, email sender and SSLCommerz account. Switch brand in the sidebar, or choose "All brands" for the group view. Clients are shared across the group.
- **PDF** invoices and quotations with the brand's logo (download link, and attached to emails).
- **SSLCommerz online payment** from the invoice link (cards, bKash, Nagad, Rocket, net banking). Payments are verified with SSLCommerz's validation API before they are recorded, and a receipt is emailed.
- **Blog** per brand (public at `/b/<brand-slug>`) and **newsletters** to clients and/or leads of one brand or the whole group, with unsubscribe links.

- **Clients & leads**: track people who enquired but haven't bought yet (lead status: new → contacted → quoted → won/lost), notes timeline, birthday, source.
- **Quotations**: line items, discount, VAT; share a private link where the client can **accept or decline online**; convert to an invoice in one click.
- **Proposals**: block editor (text, headings, images, YouTube/Loom/Vimeo or uploaded video, timeline, team, portfolio, FAQ) with per-brand templates and merge fields. One private link can carry a quotation's pricing and an Accept button, or the proposal can go out on its own. Views are tracked (team visits are not counted), unanswered proposals get automatic follow-ups, and there is a PDF version (videos become links).
- **Invoices & payments**: draft → sent → partial → paid / overdue; record payments (bKash, Nagad, Rocket, bank, cash, card) with receipts; printable / save as PDF.
- **Products catalog**: each brand has its own products (maintenance, ad campaigns, development, digital products), grouped, one-time or recurring with a price per billing cycle. Pick them as line items on quotations and invoices.
- **Services**: what each client has bought, from a product or custom. Tracks status (pending, active, on hold, completed, cancelled) and the next due date. "Create renewal invoice" bills the next period once; paying it moves the due date forward. Maintenance services carry their own update log.
- **Update log**: record every update and version upgrade on a client's website or software; choose what the client can see.
- **Client portal with login** (`/portal`): the team invites a client from the client's page; the client sets a password from the email (or signs in with a one-time email link, or resets a forgotten password). Each client sees only their own services, renewal dates and update logs, invoices, quotations and proposals. Clients can **order services** from the brand's catalog (products marked "Show in portal"), **pay several invoices of one brand in one SSLCommerz checkout**, and **request cancellation** (now or at the end of the paid period), which the team approves or dismisses on the service page (unpaid invoices of a cancelled service are cancelled with it). Turning portal access off signs the client out everywhere. Single-document links (`/i/`, `/q/`, `/p/`) still work without a login.
- **Emails**: quotation, invoice, payment receipt, portal invite and sign-in links. **Automations** (daily cron): renewal invoices created and emailed a set number of days before each recurring service's due date (one per period), unpaid services put on hold a set number of days after the due date (with an email; paying makes them active again), follow-ups for quotations that weren't accepted, payment reminders, renewal reminders before a plan expires, birthday wishes, and marking invoices overdue. Every email is recorded in the email log.

Next ideas: manual payment submission by clients (bKash TrxID upload), Bangla UI, task/ticket tracking.

## Tech stack

Next.js 16 (App Router, server actions) · TypeScript · PostgreSQL · Prisma 7 · Tailwind CSS 4 · Nodemailer (any SMTP provider).

## Getting started

```bash
cp .env.example .env          # fill in DATABASE_URL, AUTH_SECRET, ADMIN_PASSWORD ...
npm install
npm run db:deploy             # or `npm run db:migrate` while developing
npm run db:seed               # creates the admin user; SEED_DEMO=1 adds demo data
npm run dev
```

Open http://localhost:3000 and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Then go to
**Settings** to set your company details, payment instructions and automation timings.

## Email

Set the `SMTP_*` and `MAIL_FROM` variables. Without `SMTP_HOST`, emails are not sent; they are
only written to the email log, which is handy for development.

## SSLCommerz

In **Brands → (brand) → SSLCommerz**, tick "Let clients pay online", enter the Store ID and Store password,
and keep "Sandbox" ticked while testing (free sandbox account at developer.sslcommerz.com). Untick
Sandbox with your live credentials to go live. `APP_URL` must be the public HTTPS address, because
SSLCommerz sends the customer back to `APP_URL/api/payments/sslcommerz/...`.

## Daily automations

`GET /api/cron/daily` with header `Authorization: Bearer $CRON_SECRET` runs all automations. It is
safe to call more than once a day. On Vercel, `vercel.json` schedules it daily. Elsewhere, use any
cron service, for example:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://crm.example.com/api/cron/daily
```

Admins can also press **Run automations now** in Settings. The billing automation (renewal invoice lead days, on-hold days, both can be turned off) is configured in **Settings → Billing automation**.

## Deploying on Dokploy

The repo ships a `Dockerfile` and a `docker-compose.yml` with three services: `app` (the CRM),
`db` (PostgreSQL 16 with a persistent volume) and `cron` (calls the daily automations).
On every start the app applies database migrations and makes sure the admin user exists.

1. In Dokploy, create a project, then **Create Service → Compose**.
2. Provider: GitHub (or Git), repository `abdullahbinziad/CRM`, branch `main`, compose path `./docker-compose.yml`.
3. **Environment** tab: paste and fill these:
   ```
   POSTGRES_PASSWORD=<long random password>
   AUTH_SECRET=<openssl rand -base64 48>
   CRON_SECRET=<another random string>
   APP_URL=https://crm.yourdomain.com
   ADMIN_EMAIL=you@yourdomain.com
   ADMIN_PASSWORD=<your login password>
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=you@yourdomain.com
   SMTP_PASS=<app password>
   MAIL_FROM=Flexi Technology <you@yourdomain.com>
   CRON_TIME=03:00
   ```
4. **Domains** tab: add `crm.yourdomain.com`, service `app`, port `3000`, HTTPS on (Let's Encrypt).
   Point the domain's DNS A record to the Dokploy server's IP.
5. Press **Deploy**. Open the domain and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Changing `ADMIN_PASSWORD` later does not change an existing user's password; add new team members
from Settings. Use an HTTPS domain: the login cookie is marked secure when `APP_URL` starts with `https://`.

## Deploying elsewhere

Any Node.js host with PostgreSQL works (Vercel + Neon/Supabase, Railway, a VPS with PM2, ...):

```bash
npm install && npm run db:deploy && npm run build && npm start
```

## Code layout

- `src/components/ui` shared building blocks (buttons are CSS utilities in `globals.css`; badges, cards, fields, tabs, empty states, flash messages).
- `src/components/layout` the sidebar, top header (workspace switcher, account menu), navigation config and mobile drawer.
- `src/features/<area>` one folder per business area (`catalog`, `services`, `updates`, `proposals`, `portal`): server actions, queries, form parsing, constants and that area's components.
- `src/app` routes only; pages compose features. `src/app/portal/(auth)` holds the client sign-in pages and `src/app/portal/(app)` the signed-in portal.
- `src/features/portal` client sessions (a separate signed cookie with a version that is bumped on password change or when access is turned off), one-time hashed email tokens, rate-limited sign-in, orders and multi-invoice payment.
- `src/lib` cross-cutting helpers (database, auth, brands, email, PDFs, billing cycles).
