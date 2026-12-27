# LastMinuteCBSE — Setup & Deployment Guide (Manual UPI + Supabase + Resend)

This storefront uses **Supabase** (PostgreSQL + RLS + Auth + Realtime + Private Storage) and **Resend** (transactional emails) for 24/7 manual UPI payment verification and automatic PDF delivery.

> **Important:** Live payments are **disabled by default** until you confirm your UPI QR code is approved for business collections.

---

## 1. Create Supabase Project & Run Schema

1. Create a project in [Supabase](https://supabase.com/).
2. Open **SQL Editor → New Query**.
3. Copy and run the entire contents of `supabase/schema.sql`.
   This creates:
   - `admin_users` (`super_admin` and `verifier` roles with RLS)
   - `store_settings` (UPI details, QR URL, ETA, `live_payments_enabled = false`)
   - `products` (seeded with `bst-class-12-2027` at `₹49`)
   - `orders` (strictly private, unique `order_code` & `utr`, audit columns, `processing_seconds`)
   - `order_pings` (zero-PII Realtime notification table)
   - `order_events` (audit timeline)
   - `rate_limits` + atomic `check_rate_limit` RPC
   - Private storage bucket `revision-pdfs` (`public = false`)
   - Public storage bucket `store-assets` (`public = true`, for the unmodified QR image only)

## 2. Upload the Paid PDF to Private Storage

1. Go to **Supabase Dashboard → Storage → `revision-pdfs`** (confirm it says **Private**).
2. Upload `private-assets/LastMinuteCBSE-BST-2027.pdf` as `LastMinuteCBSE-BST-2027.pdf`.
3. Never place the paid PDF inside `public/`.

## 3. Create Your First Super Admin (Owner)

1. Go to **Supabase Dashboard → Authentication → Users → Add user → Create new user**.
2. Enter your owner email and a strong password (check **Auto Confirm User**).
3. Copy the new user's **UUID** and run in SQL Editor:

```sql
insert into public.admin_users (user_id, email, display_name, role, active)
values ('YOUR-AUTH-USER-UUID', 'owner@example.com', 'Owner', 'super_admin', true)
on conflict (user_id) do update set role = 'super_admin', active = true;
```

Once signed in at `/admin`, you can create **Payment Verifier** team accounts directly from the **Verification Staff** tab. Verifiers are blocked server-side from customer emails, revenue stats, pricing, QR updates, settings, and Resend PDF triggers.

## 4. Configure Resend Transactional Emails

1. Create an account at [Resend](https://resend.com/) and verify your sending domain (recommended: e.g. `orders@yourdomain.com`).
2. Generate an API key and set:
   - `RESEND_API_KEY`
   - `RESEND_FROM_EMAIL=LastMinuteCBSE <orders@yourdomain.com>`
   - `ADMIN_NOTIFICATION_EMAIL=you@yourdomain.com`

## 5. Configure Environment Variables

Copy `.env.example` to `.env.local` (or add the same variables in Vercel → Project Settings → Environment Variables):

- `NEXT_PUBLIC_SITE_URL` (e.g. `https://lastminutecbse.in`)
- `NEXT_PUBLIC_SUPPORT_EMAIL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (**server-only**)
- `RATE_LIMIT_SALT` (generate 32+ random chars)
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ADMIN_NOTIFICATION_EMAIL`
- `DOWNLOAD_LINK_TTL_HOURS=72` (optional)

## 6. Enable Live Payments (ONLY After Business QR Approval)

1. Sign in to `/admin` as **Super Admin** → **QR & Settings**.
2. Upload your **original, unmodified** business UPI QR image (PNG/JPG/WebP — stored raw without resizing or re-encoding).
3. Enter your **UPI ID** and **Verified Recipient Name**.
4. Check **Enable live payments (database toggle)** and click **Save Settings**.
5. Set BOTH environment flags and redeploy:
   - `NEXT_PUBLIC_PAYMENTS_ENABLED=true`
   - `UPI_PAYMENTS_APPROVED=true`

Both the env gate AND the database toggle must be `true`, and both QR image + UPI ID must be configured, before `/checkout` accepts live submissions.

## 7. Security & Operations Summary

- **Never approve based only on a submitted UTR.** Admins must check their actual UPI bank/app transaction history and confirm the incoming credit before checking the required confirmation box.
- **Duplicate approval lock:** Atomic conditional Postgres updates ensure two admins cannot approve or reject the same order concurrently (`409 Conflict`).
- **Delayed Order Alerts:** Pending orders highlight **yellow after 15 minutes** and **red after 30 minutes** automatically.
- **Private PDF Delivery:** Email links use a random 256-bit token (only its SHA-256 hash is stored in the DB) that redirects via a 60-second Supabase signed URL and expires after `DOWNLOAD_LINK_TTL_HOURS`.
- **Anti-Spam:** Honeypot field, minimum fill timing check, strict Zod validation, unique UTR constraint, and persistent Postgres rate limiting (5/15m per IP hash, 3/15m per email hash).
