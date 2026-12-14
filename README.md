# Flexi CRM

A CRM for running an IT agency: leads and clients, online quotations, invoices and payments,
recurring maintenance plans, a client-facing update log and portal, and automatic follow-up emails.

## Features (MVP)

- **Clients & leads**: track people who enquired but haven't bought yet (lead status: new → contacted → quoted → won/lost), notes timeline, birthday, source.
- **Quotations**: line items, discount, VAT; share a private link where the client can **accept or decline online**; convert to an invoice in one click.
- **Invoices & payments**: draft → sent → partial → paid / overdue; record payments (bKash, Nagad, Rocket, bank, cash, card) with receipts; printable / save as PDF.
- **Maintenance plans**: monthly, quarterly, half-yearly or yearly; expiry tracking; one-click renewal that extends the plan and creates the renewal invoice.
- **Update log**: record every update and version upgrade on a client's website or software; choose what the client can see.
- **Client portal**: a private link per client showing amount due, invoices, maintenance plans with remaining time, and the update history.
- **Emails**: quotation, invoice, payment receipt, portal link. **Automations** (daily cron): follow-ups for quotations that weren't accepted, payment reminders, renewal reminders before a plan expires, birthday wishes, and marking invoices overdue. Every email is recorded in the email log.

Phase 2 ideas: newsletter / blog campaigns, online payment gateway (SSLCommerz/bKash), Bangla UI, file attachments, PDF attachments in emails, task/ticket tracking.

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

## Daily automations

`GET /api/cron/daily` with header `Authorization: Bearer $CRON_SECRET` runs all automations. It is
safe to call more than once a day. On Vercel, `vercel.json` schedules it daily. Elsewhere, use any
cron service, for example:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://crm.example.com/api/cron/daily
```

Admins can also press **Run automations now** in Settings.

## Deploying

Any Node.js host with PostgreSQL works (Vercel + Neon/Supabase, Railway, a VPS with PM2, ...):

```bash
npm install && npm run db:deploy && npm run build && npm start
```
