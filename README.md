# All Bengal Municipal Workmens Federation (ABMWF)

District, Municipality, Municipal Corporation, Membership, Financial Collection, Conference, Receipt, Unit Committee, and District Committee Management System.

Built by modifying the existing React + TypeScript + Tailwind CSS frontend and Node.js + Express + TypeScript backend, migrated to **Supabase PostgreSQL** and **Supabase Authentication** while preserving the original institutional design system.

---

## Architecture

- **Frontend (`client/`)**: React 19, Vite, TypeScript, Tailwind CSS, Axios, Lucide React
- **Backend (`server/`)**: Node.js, Express, TypeScript, Zod, Helmet, CORS, Rate Limiting, `@supabase/supabase-js`, `exceljs`, `pdfkit`
- **Database & Auth**: Supabase PostgreSQL (5 normalized relational tables + Row Level Security + atomic RPC functions) & Supabase Auth (administrator-only, no public registration)

---

## Database Setup (Separate ABMWF Supabase Project)

1. Create a **new, separate** Supabase project for ABMWF. Do **not** connect to any ABMPS database.
2. Open the **SQL Editor** in your Supabase dashboard and run:
   1. [`server/sql/001_schema.sql`](server/sql/001_schema.sql) — creates `districts`, `municipalities`, `membership_records`, `unit_committees`, `district_committees`, indexes, `updated_at` triggers, Row Level Security policies, and atomic RPC functions (`create_municipality_with_details`, `update_municipality_with_details`).
   2. [`server/sql/002_seed_west_bengal.sql`](server/sql/002_seed_west_bengal.sql) — seeds all 23 districts of West Bengal along with official municipalities and municipal corporations (idempotent, no fabricated contact/financial records).
3. In **Authentication → Users**, create your administrator user account (public sign-up should be disabled in **Authentication → Providers → Email**).
   - Recommended: set `app_metadata` to `{ "role": "admin" }` on the admin user.

---

## Environment Variables

Copy the template files and fill in your new ABMWF credentials (never commit `.env` files):

### Backend (`server/.env`)
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

SUPABASE_URL=https://your-abmwf-project.supabase.co
SUPABASE_ANON_KEY=your-abmwf-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-abmwf-supabase-service-role-key

# Optional comma-separated allowlist of administrator emails
ADMIN_EMAILS=admin@abmwf.org
REQUIRE_ADMIN_ROLE=false
```

### Frontend (`client/.env`)
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME="ABMWF Admin Portal"
VITE_ORG_NAME="All Bengal Municipal Workmens Federation"
VITE_ORG_SHORT_NAME="ABMWF"
```

---

## Running the Application

```bash
# Install dependencies (root, server, and client)
npm run install:all

# Run both backend and frontend in development mode
npm run dev

# Or run separately
npm run dev:server
npm run dev:client

# Build for production
npm run build

# Start production server
npm start
```

---

## Key Features

- **Administrator Authentication**: Supabase Auth sign-in with show/hide password, protected routes, backend JWT verification, password change, and disabled public registration.
- **Dynamic Dashboard Summary Cards**: Total Districts, Total Municipalities, Total Municipal Corporations, Total Members, and Total Amount (INR `₹1,25,000.00`).
- **District & Year Filtering**: Searchable West Bengal district dropdown (`All Districts` + alphabetical list), membership year selector, municipality type filter, and instant reset.
- **District Committee Management**: Centrally managed per district & year (District Conference Date, Secretary, President, Cashier with clickable `tel:` links).
- **Municipality Management Table**: Sticky header, fixed action column, sorting, search (municipality or receipt number), pagination (`10`, `25`, `50`, `100`), hides District column when a single district is selected, and shows exact totals across all matching records.
- **Full CRUD & Atomic Transactions**: Large responsive Add/Edit modal (Sections A–D), read-only View modal (Sections A–F with collapsible District Committee), safe year-scoped deletion preserving history (permanent delete allowed only when no historical records exist).
- **Exports & Print**: Excel (`.xlsx`), PDF (`.pdf`), separate Committee Contact Reports (Excel/PDF), and print-ready ABMWF report view.

---

## API Endpoints

- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`
- `GET /api/dashboard/stats`
- `GET /api/districts`, `GET /api/districts/:id`
- `GET /api/districts/:id/committee?year=YYYY`, `POST /api/districts/:id/committee`, `PUT /api/districts/:id/committee/:year`
- `GET /api/municipalities`, `GET /api/municipalities/:id?year=YYYY`, `POST /api/municipalities`, `PUT /api/municipalities/:id`, `DELETE /api/municipalities/:id?year=YYYY`
- `GET /api/municipalities/:id/committee?year=YYYY`, `POST /api/municipalities/:id/committee`, `PUT /api/municipalities/:id/committee/:year`
- `GET /api/records`, `GET /api/records/:id`, `POST /api/records`, `PUT /api/records/:id`, `DELETE /api/records/:id`
- `GET /api/export/excel`, `GET /api/export/pdf` (pass `report=committee` for committee contacts)
