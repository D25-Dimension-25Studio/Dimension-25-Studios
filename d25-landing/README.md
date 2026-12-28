# D25 — Dimension TwentyFive Studios

Monorepo setup for **Dimension TwentyFive Studios**, strictly separating the **public marketing website** (`d25-landing`) from the **Admin Panel, CRM, and backend APIs** (`d25-admin`) so no administrative routes or server secrets live in the public frontend deployment.

---

## Architecture Overview

```text
D:\Dimension 25 Studios\                  (Git repository root)
├── d25-landing\                          (Public website — Port 3000)
│   ├── public\                           (Logo, 3D model, images)
│   ├── src\app\                          (/, /about-us, /hire-us, /portfolio, /services/[slug])
│   ├── src\components\                   (Navbar, Footer, Hero, 3D CoffeeCan, sections)
│   └── .env.local                        (NEXT_PUBLIC_INQUIRY_API_URL only — no backend secrets)
│
└── d25-admin\                            (Standalone Admin Panel & Backend APIs — Port 3001)
    ├── supabase\
    │   ├── migrations\
    │   │   ├── 0001_d25_v2_schema.sql    (Core tables, RLS policies, grants, storage bucket)
    │   │   └── 0003_admin_crm_expansion.sql (Clients, SOP, Operations, Payments, module RBAC)
    │   └── seed\
    │       └── 0002_initial_content.sql  (Service divisions + draft portfolio candidates)
    ├── src\app\admin\                    (Protected Admin & CRM UI)
    ├── src\app\admin-security\           (CTO TOTP MFA enrollment & challenge)
    ├── src\app\api\                      (/api/inquiries with CORS + /api/admin/* endpoints)
    └── .env.local                        (Supabase keys, ALLOWED_ORIGINS, Resend, Sheets webhook)
```

### Security Isolation
- **`d25-landing`** contains **zero** `/admin` routes, **zero** `/api/*` endpoints, and **zero** database/email secret keys.
- **`d25-admin`** holds `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and all internal CRM/CMS logic.
- Public forms (`Contact` on `/` and `HireUsForm` on `/hire-us`) submit via `POST` to `NEXT_PUBLIC_INQUIRY_API_URL` (`d25-admin/src/app/api/inquiries/route.ts`), which enforces `ALLOWED_ORIGINS` CORS headers, Zod validation, honeypot filtering, and IP rate limiting.

---

## Tech Stack

- **Framework**: Next.js `16.2.10` (App Router + Turbopack), React `19.2.4`, TypeScript `5`
- **Styling**: Tailwind CSS `v4` (`@tailwindcss/postcss`), `lucide-react`
- **Public Frontend Motion & 3D**: Framer Motion, GSAP, Lenis, Three.js (`@react-three/fiber`, `@react-three/drei`)
- **Backend, Auth & Storage** (`d25-admin`): Supabase (`@supabase/supabase-js`, `@supabase/ssr`) with PostgreSQL RLS & TOTP MFA
- **Validation & Notifications** (`d25-admin`): Zod `4`, Resend email alerts, optional Google Sheets webhook sync

---

## Public Website (`d25-landing`)

### Routes
- `/` — Landing page (Hero + 3D model, About, Services, Featured Work Marquee, Process, Testimonials, Contact inquiry form)
- `/portfolio` — Filterable portfolio showcase
- `/services/[slug]` — Dedicated service pages (`web-development`, `branding-and-design`, `media-production`)
- `/about-us` — Studio overview, capabilities, and team
- `/hire-us` — Multi-section project inquiry form

### Environment Variables (`d25-landing/.env.local`)
See `d25-landing/.env.example`:
```env
NEXT_PUBLIC_INQUIRY_API_URL=http://localhost:3001/api/inquiries
```

---

## Admin Panel & CRM (`d25-admin`)

### 7 Navigation Sections
1. **Dashboard (`/admin`)**: Live metrics calculated from database records — 14 KPIs (keeping open pipeline estimate, confirmed revenue, collections, and outstanding payments separate), 6 interactive charts (Line, Bar, Pie, Doughnut, Funnel, Stacked Bar), and dynamic filters (Date range, City, Service category, Client status, Project status, Assigned member).
2. **CRM (`/admin/leads`)**: Unified inbox for `Contact`, `Hire Us`, manual leads, and bulk CSV import; pipeline stages (`New` → `Contacted` → `Discovery` → `Proposal Sent` → `Won` / `Lost` / `On Hold` / `Not Qualified`); follow-up dates; communication history; CSV export; Resend/Sheets notification retry; and **automatic `Won` → Client conversion** with duplicate prevention.
3. **Clients (`/admin/clients`)**: Dedicated client profiles (auto-converted from `Won` leads or created directly), Relationship Manager & execution team assignment, SWOT & DOC notes, document uploads (`d25-media`), payment ledger, meeting/call history, and the interactive **D25 Client SOP** checklist (Sections A–E, including Client Policies).
4. **Operations (`/admin/operations`)**: Client project tracking (`Technology`, `Design`, `Media`), confirmed project values, deadlines, design revision limits (`revisions_used / max_revisions`), and task/content/meeting/shoot schedules.
5. **Analytics (`/admin/analytics`)**: Sales, marketing, finance, and operations analytics using live workspace records.
6. **Website (`/admin/website`)**: Portfolio case study CMS (`/admin/portfolio`), Services & Testimonials (`/admin/content`), with public publishing restricted to the CTO and gated by confirmed media/client rights.
7. **Administration (`/admin/settings`, CTO-only)**: Team account creation, role & module-wise `view / create / edit / delete` permission matrix, account activation/deactivation, centralized website settings, form health logs (`submission_logs`), and audit logs (`audit_logs`).

### RBAC & CTO Security
- **Mayur (`cto_admin`)** is the sole system administrator with mandatory TOTP MFA (`aal2`) verification via `/admin-security`.
- Additional roles (`ceo_oversight`, `sales`, `marketing`, `cinematography`) are restricted server-side via RLS and module-level permissions; `Administration` and public website publishing remain CTO-only.

### Environment Variables (`d25-admin/.env.local`)
See `d25-admin/.env.example`:
```env
# Supabase (Backend & Admin Only)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Allowed frontend origins for CORS on /api/inquiries
ALLOWED_ORIGINS=http://localhost:3000,https://d25.studio

# Optional Email Alerts (Resend)
RESEND_API_KEY=
RESEND_FROM_EMAIL=D25 Studio <notifications@d25.studio>
INQUIRY_NOTIFY_TO=hello@d25.studio

# Optional Google Sheets Webhook
GOOGLE_SHEETS_WEBHOOK_URL=

# Admin App URL
NEXT_PUBLIC_SITE_URL=http://localhost:3001
```

---

## Local Development Setup

### 1. Database Setup (Supabase SQL Editor)
Run these files in order inside your Supabase project's **SQL Editor**:
1. `d25-admin/supabase/migrations/0001_d25_v2_schema.sql`
2. `d25-admin/supabase/seed/0002_initial_content.sql`
3. `d25-admin/supabase/migrations/0003_admin_crm_expansion.sql`

### 2. Create the CTO Auth Account
1. In **Supabase → Authentication → Users → Add user**, create the CTO user with **Auto Confirm User** checked.
2. Link the CTO row in `public.profiles` via **SQL Editor**:
   ```sql
   insert into public.profiles (id, email, full_name, role_title, system_role, is_active, show_on_website, display_order)
   select id, email, 'Mayur', 'Co-founder & CTO', 'cto_admin', true, true, 2
   from auth.users
   where lower(email) = lower('<CTO_EMAIL>')
   on conflict (id) do update
   set system_role = 'cto_admin',
       is_active = true,
       full_name = 'Mayur',
       role_title = 'Co-founder & CTO';
   ```
3. Ensure **TOTP Multi-Factor Authentication** is enabled in **Supabase → Authentication → Multi-Factor Authentication**.

### 3. Install Dependencies & Run Both Apps
In Terminal 1 (**Admin & Backend API — `http://localhost:3001`**):
```bash
cd d25-admin
npm install --legacy-peer-deps
npm run dev
```

In Terminal 2 (**Public Website — `http://localhost:3000`**):
```bash
cd d25-landing
npm install --legacy-peer-deps
npm run dev
```

---

## Verification Commands

- **Public Website (`d25-landing`)**:
  - `npx tsc --noEmit`
  - `npm run build`
- **Admin & Backend (`d25-admin`)**:
  - `npx tsc --noEmit`
  - `npm run lint`
  - `npm run build`

---

## Deployment (Recommended: Two Separate Vercel Projects)

Create **two separate projects** connected to this repository:
1. **Public Website Project**:
   - **Root Directory**: `d25-landing`
   - **Env Vars**: `NEXT_PUBLIC_INQUIRY_API_URL=https://admin.d25.studio/api/inquiries`
2. **Admin & API Project**:
   - **Root Directory**: `d25-admin`
   - **Env Vars**: Supabase credentials, `ALLOWED_ORIGINS=https://d25.studio`, `NEXT_PUBLIC_SITE_URL=https://admin.d25.studio`, and optional `RESEND_*` / `GOOGLE_SHEETS_WEBHOOK_URL`

> **Git Security Note**: Verify that `.env.local`, `node_modules/`, and `.next/` are ignored by `.gitignore` in both `d25-landing` and `d25-admin` before committing or pushing.
