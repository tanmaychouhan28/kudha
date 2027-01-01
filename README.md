<div align="center">
  <img src="./client/public/favicon.svg" alt="KUDHA Logo" width="84" height="84" />

  <h1>KUDHA</h1>
  <p><strong>Your Scrap. Your Price. Your Convenience.</strong></p>
  <p>A smart household scrap collection platform connecting homes in <strong>Bhayandar &amp; Mira Road</strong> with verified local Raddi Walas for transparent, doorstep pickups.</p>

  <p>
    <img src="https://img.shields.io/badge/React-18-14452F?style=for-the-badge&logo=react&logoColor=white" alt="React 18" />
    <img src="https://img.shields.io/badge/TypeScript-5-227A4E?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Express-Node.js-14452F?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
    <img src="https://img.shields.io/badge/Prisma-SQLite-227A4E?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3-D99B26?style=for-the-badge&logo=tailwindcss&logoColor=1E2421" alt="Tailwind CSS" />
  </p>
</div>

<p align="center">
  <img src="./client/public/images/kudha-hero-bin.jpg" alt="KUDHA Household Scrap Collection" width="460" />
</p>

---

## Why KUDHA?

Selling household scrap shouldn't mean guessing rates or calling ten dealers. **KUDHA** keeps the experience simple, fair, and strictly for **household scrap**:

- **Unit-clear comparisons** — never confuse `₹/kg` with `₹/piece`.
- **Direct payouts (0% commission)** — final scrap payment is settled directly between the customer and the dealer after physical weighing.
- **Flat dealer subscription model** — shops pay **₹1,111 / month** or **₹11,111 / year** (save ₹2,221/yr) to list their shop and accept pickups.
- **Privacy first** — customer phone numbers and full addresses stay hidden until a dealer accepts the request.
- **Built-in live chat & status updates** — every dealer status change (`Accepted`, `On The Way`, `Arriving Soon`, `Collected`, `Completed`) automatically posts a status card inside the chat.

---

## Key Features

### Customer Experience
- **Login-gated selling flow** — requires sign in before starting `/sell`; dealers are redirected cleanly to their dashboard.
- **5-Step Sell Scrap Flow** with `sessionStorage` draft auto-save:
  1. Select one or more of the **10 household scrap categories**
  2. Enter optional approximate quantities (unit-aware: `kg`, `piece`, or `Custom quotation`)
  3. Upload up to **5 scrap photos** (JPG / PNG / WEBP, max 5 MB) with gallery, phone camera capture, drag-and-drop, replace, and remove
  4. Choose location via **GPS**, saved household addresses, or manual 6-digit PIN code
  5. Compare nearby listed dealers on an interactive **Google Maps / OpenStreetMap** map sorted by **Best Price**, **Nearest**, **Highest Rating**, or **Fastest Pickup**
- **Fair Best Price ranking** — prioritizes dealers who accept all requested items before comparing totals.
- **Booking tracking** — connected checkmark stepper, manual ETA banner updated by the dealer, reschedule/cancel modals (past dates blocked), direct call, static bottom-right chat window, and post-pickup ratings.
- **Multiple saved household addresses** CRUD in `/profile`.

### Dealer Dashboard (`/dealer/dashboard`)
- **Sidebar workspace** with Overview, New Requests, Active Bookings, Today's Pickups, Completed, Scrap Rates, Subscription, Reviews, and Shop Profile.
- **Overview & analytics** — KPI strip + 7-day **Recharts** bar chart of direct scrap payouts (`0%` platform cut).
- **Subscription gating** — only dealers with an active, non-expired Monthly (`₹1,111`) or Yearly (`₹11,111`) plan are listed to customers or can accept bookings.
- **Photo Lightbox** — zoomable customer scrap photos with Prev/Next navigation right inside each request card.
- **Forward-only status state machine** — prevents moving bookings backwards or modifying completed/cancelled/rejected orders.
- **Booking search filter** by `#bookingNumber`, customer name, area, or PIN code.
- **Full price matrix** — independently toggle and price all 10 household categories.

---

## Household Scrap Categories

| # | Category | Pricing Unit | Sample Rate |
| :-: | :--- | :--- | :--- |
| 1 | Newspaper / Raddi | `per kg` | ~₹14/kg |
| 2 | Old Books | `per kg` | ~₹12/kg |
| 3 | Magazines | `per kg` | ~₹10/kg |
| 4 | Cardboard | `per kg` | ~₹8/kg |
| 5 | Plastic Bottles | `per kg` | ~₹15/kg |
| 6 | Plastic Dabba / Containers | `per piece` | ~₹3/piece |
| 7 | Iron Scrap | `per kg` | ~₹28/kg |
| 8 | Aluminium | `per kg` | ~₹110/kg |
| 9 | Old Electronics | `per piece` | ~₹150/piece |
| 10 | Other Household Scrap | `Custom quotation` | Quote |

> *Sample rates are illustrative only. Every dealer sets their own live rates, and final payout is confirmed after physical inspection.*

---

## Service Coverage (Bhayandar & Mira Road)

| Area | PIN Code |
| :--- | :--- |
| **Mira Road East** | `401107` |
| **Bhayandar West** | `401101` |
| **Bhayandar East** | `401105` |
| **Mira Road West / Kashimira** | `401104` |
| **Dahisar East** *(nearby)* | `400068` |
| **Naigaon East** *(nearby)* | `401208` |

---

## Revenue Model

| Plan | Price | Duration | Benefits |
| :--- | :--- | :--- | :--- |
| **Monthly Plan** | **₹1,111** / month | 30 days | Listed in search, unlimited requests, chat, photo view, **0% commission** |
| **Yearly Plan** | **₹11,111** / year | 365 days | Save **₹2,221/yr** (~₹926/mo), everything in Monthly, **0% commission** |

*Demo mode activates plans immediately without charging a card; plug in Razorpay or UPI AutoPay for live production billing.*

---

## Architecture

```mermaid
flowchart LR
  C["React + Vite Client\n(Port 3000)"] -->|"/api & /uploads proxy"| S["Express + TypeScript API\n(Port 5000)"]
  S --> P["Prisma ORM"]
  P --> DB[("SQLite DB\nserver/prisma/dev.db")]
  S --> U["Local Uploads\nserver/uploads/"]
  C --> M["Google Maps (@vis.gl/react-google-maps)\nor OpenStreetMap Fallback (Leaflet)"]
```

### Design System (60–30–10)
| Role | Color | Hex |
| :--- | :--- | :--- |
| **60% Neutral Paper** | Warm Recycled Paper / Kraft Sand / Card White | `#F4F1EA` · `#EBE6DC` · `#FFFFFF` |
| **30% Brand Green** | Deep Forest Green / Eco Emerald / Soft Tint | `#14452F` · `#227A4E` · `#E4F0E9` |
| **10% Value Accent** | Brass Gold | `#D99B26` |

---

## Project Structure

```text
kudha/
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── public/
│   │   ├── favicon.svg         # KUDHA house-leaf SVG logo & tab icon
│   │   └── images/
│   │       └── kudha-hero-bin.jpg
│   └── src/
│       ├── api/client.ts       # Typed fetch wrapper with JWT auth
│       ├── components/common/  # Navbar, KudhaLogo, DealerMap, ChatDrawer, Reveal, StatusBadge
│       ├── context/            # AuthContext & ToastContext
│       ├── pages/
│       │   ├── HomePage.tsx
│       │   ├── customer/       # CustomerAuthPage, SellScrapPage, MyBookingsPage, ProfilePage
│       │   └── dealer/         # DealerAuthPage, DealerDashboardPage
│       └── types/index.ts
├── server/                     # Node.js + Express + Prisma backend
│   ├── prisma/
│   │   ├── schema.prisma       # Users, SavedAddress, Dealer, ScrapCategory, DealerPrice, ScrapRequest, Booking, Message, Review
│   │   └── seed.ts             # Clean seed (Tanmay + 1 subscribed shop)
│   └── src/
│       ├── controllers/        # auth, scrap, booking, dealer
│       ├── middleware/         # JWT auth, role guard, error handler
│       ├── routes/api.ts       # REST API routes + multer photo uploads
│       └── services/geoService.ts
└── .env.example                # Environment template
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+
- **npm** 9+

### 1. Clone & Install

```bash
git clone https://github.com/tanmaychouhan28/kudha.git
cd kudha
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment

Create `server/.env` (based on `.env.example`):

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
```

Optional — to use **Google Maps** instead of the default OpenStreetMap/Leaflet preview, create `client/.env`:

```env
VITE_API_BASE_URL="/api"
VITE_GOOGLE_MAPS_API_KEY="your_google_maps_api_key"
```

### 3. Setup Database & Seed Demo Accounts

```bash
cd server
npx prisma db push
npx prisma generate
npm run db:seed
cd ..
```

### 4. Run Locally

```bash
npm run dev
```

- **Frontend**: `http://localhost:3000/`
- **Backend API**: `http://localhost:5000/health`

*(On Windows PowerShell if execution policy blocks `npm.ps1`, use `npm.cmd run dev`.)*

---

## Deploy on Render

This repository includes a single-service **`render.yaml`** Blueprint where the Express server builds and serves the React frontend (`client/dist`), `/api`, and `/uploads` from one Web Service.

### Option A — Blueprint (Recommended)
1. Sign in to [Render](https://dashboard.render.com/) and click **New → Blueprint**.
2. Connect the GitHub repo `tanmaychouhan28/kudha` (branch `main`).
3. Render reads `render.yaml` automatically and configures `kudha` (`region: singapore`, `/health` check, and auto-generated `JWT_SECRET`).
4. Click **Apply**. On first boot, KUDHA pushes the Prisma schema and automatically seeds the 10 household categories + demo accounts (`Tanmay` and `Ramesh Raddi Center`) if the database is empty.

### Option B — Manual Web Service
| Setting | Value |
| :--- | :--- |
| **Runtime** | `Node` |
| **Build Command** | `npm run render:build` |
| **Start Command** | `npm run start` |
| **Health Check Path** | `/health` |
| **Env Vars** | `NODE_ENV=production`, `DATABASE_URL=file:./dev.db`, `JWT_SECRET=<random>`, `JWT_EXPIRES_IN=7d` |

*(Optional: add `VITE_GOOGLE_MAPS_API_KEY` before building to enable Google Maps instead of the built-in OpenStreetMap/Leaflet map.)*

> **Storage note:** Render's **Free** tier uses an ephemeral filesystem — SQLite data (`dev.db`) and uploaded photos (`uploads/`) reset on redeploy or spin-down. For permanent storage, upgrade to a **Starter** plan and attach a Persistent Disk at `/var/data` with `DATABASE_URL=file:/var/data/dev.db` and `UPLOADS_DIR=/var/data/uploads` (or migrate Prisma to PostgreSQL + Cloudinary).

---

## Demo Accounts (Local Seed)

| Role | Login | Password / PIN | Notes |
| :--- | :--- | :--- | :--- |
| **Customer (Tanmay)** | `9820011223` | `123456` | Default address in Mira Road East (`401107`) |
| **Subscribed Dealer** | `9820111001` | `123456` | `Ramesh Raddi Center` — **Yearly Active (₹11,111)** |

---

## Key API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/customer/register` · `/login` | Customer registration & mobile login |
| `POST` | `/api/auth/dealer/register` · `/login` | Dealer registration & login |
| `GET` | `/api/scrap/categories` | All 10 household categories & PIN zones |
| `POST` | `/api/scrap/upload-photos` | Upload up to 5 scrap photos (`JPG/PNG/WEBP`) |
| `POST` | `/api/dealers/discover` | Discover subscribed, in-radius dealers with unit-aware estimates |
| `GET` | `/api/dealers/:id` | Dealer profile, live prices, and verified DB reviews |
| `POST` | `/api/bookings` | Create a pickup request (duplicate-guarded & subscription-checked) |
| `GET` | `/api/bookings/my` | Customer bookings & live tracking statuses |
| `PATCH` | `/api/bookings/:id/cancel` · `/reschedule` | Cancel or reschedule pickup (auto-notifies in chat) |
| `GET` / `POST` | `/api/bookings/:id/messages` | In-app booking chat (unlocked after dealer accepts) |
| `POST` | `/api/bookings/:id/review` | Submit 1–5 star review after completion |
| `GET` | `/api/dealer/dashboard` | Dealer KPIs, 7-day payout chart, bookings, prices, subscription |
| `PUT` | `/api/dealer/prices` · `/profile` | Update household category rates or shop profile |
| `POST` | `/api/dealer/bookings/:id/accept` · `/reject` | Accept (requires active plan) or reject request |
| `PATCH` | `/api/dealer/bookings/:id/status` | Forward-only status/ETA update (auto-posts chat update) |
| `POST` | `/api/dealer/subscription` | Activate Monthly (`₹1,111`) or Yearly (`₹11,111`) plan |

---

## Privacy & Security
- Passwords hashed with `bcryptjs`; sessions protected via JWT bearer tokens.
- Customer phone number and full pickup address are masked on `REQUEST_SENT` and revealed only after the dealer accepts.
- `.env`, SQLite `.db` files, and `uploads/` are strictly git-ignored.

---

<div align="center">
  Built with care for cleaner homes and fairer local recycling. ♻️
</div>
