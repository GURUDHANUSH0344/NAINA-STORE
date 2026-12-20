# NAINA STORE — Full-Stack Online Grocery Platform

**Tagline:** Fresh Choices, Every Day.  
**Theme:** Forest Green (`#234B36`) & Warm Beige (`#F1E8D5`)  
**Stack:** React + TypeScript + Vite + Tailwind CSS + Zustand + React Hook Form + Zod + Recharts + Supabase (PostgreSQL, Auth, Storage, Realtime, RLS)

---

## 1. Prerequisites & Environment Variables

1. Create a free or paid project on [Supabase](https://supabase.com/).
2. Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

3. Fill in your Supabase project URL and **anon public key** (never use `service_role` in frontend code):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

---

## 2. Database, RLS, Functions & Storage Setup

1. Open your Supabase Dashboard → **SQL Editor**.
2. Run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
   - Creates all 16 PostgreSQL tables (`profiles`, `shop_settings`, `categories`, `products`, `product_images`, `homepage_sections`, `banners`, `offers`, `delivery_settings`, `addresses`, `orders`, `order_items`, `order_status_history`, `message_conversations`, `messages`, `admin_activity_logs`).
   - Creates atomic transactional RPCs (`place_cod_order`, `get_order_by_token`, `admin_update_order_status`, `create_customer_conversation`, `get_guest_conversation`, `send_guest_message`).
   - Enables Row Level Security (RLS) on every table and prevents customer role escalation.
   - Enables Supabase Realtime on `messages`, `message_conversations`, and `orders`.
   - Creates 4 Storage buckets (`shop-assets`, `product-images`, `category-images`, `promotional-banners`) with public read & admin-only upload/delete policies.
3. Run [`supabase/seed.sql`](supabase/seed.sql) to populate:
   - Default `NAINA STORE` configuration and delivery rules.
   - Default homepage layout sections and hero banner.
   - All 20 initial grocery categories.
   - Initial `Dog Food` (Pet Care) and `Eggs` (Non-Vegetarian & Eggs) products.

---

## 3. Creating Your First Admin Account (Password-Only `/admin/login`)

Customers shop completely as guests with **no login or registration UI**.  
The store admin signs in at `/admin/login` using **only a password** (no email or username is ever shown in the interface).

1. In Supabase Dashboard → **Authentication → Users**, click **Add user → Create new user** with your internal admin email and strong password (check **Auto Confirm User**).
2. Run this SQL in the Supabase SQL Editor to grant admin privileges in `public.profiles`:

```sql
UPDATE public.profiles
SET role = 'admin', full_name = 'Store Owner'
WHERE email = 'your-admin@example.com';
```

3. Configure the internal admin email using **one** of these two methods:
   - **Recommended (Server-Side Edge Function)**: Deploy [`supabase/functions/admin-login/index.ts`](supabase/functions/admin-login/index.ts) and set the secret on Supabase:
     ```bash
     supabase functions deploy admin-login
     supabase secrets set ADMIN_EMAIL=your-admin@example.com
     ```
   - **Alternative (Internal Env Fallback)**: Set `VITE_ADMIN_EMAIL=your-admin@example.com` in `.env` / Vercel Environment Variables (the email is used internally for Supabase Auth and never displayed in `/admin/login`).

4. Sign in at `/admin/login` with your password.

---

## 4. Local Development & Testing

```bash
npm install
npm run dev      # Start Vite dev server
npm run test     # Run Vitest unit tests
npm run lint     # TypeScript strict type-checking
npm run build    # Production build verification
```

---

## 5. Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project into [Vercel](https://vercel.com/).
3. Framework Preset: **Vite**. Build Command: `npm run build`. Output Directory: `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel **Project Settings → Environment Variables**.
5. Add a `vercel.json` SPA rewrite (already included) so React Router routes like `/admin/login` and `/products` resolve cleanly on page refresh.
