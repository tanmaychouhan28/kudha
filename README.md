# Kudha (कूड़ा) — Full-Stack Scrap Collection & Bulk Resale Platform

> **Mumbai Launch Operational Cluster**: Andheri East, Saki Naka Yard, Marol, Powai, Kurla, BKC.  
> **Business Model**: Direct buyer and processor (NOT an open marketplace). Buys recyclable scrap from households, housing societies, shops, and offices; arranges fleet collection with calibrated digital scales; separates and grades material at a dedicated facility in Saki Naka; and resells in bulk to certified wholesale recyclers, paper mills, and foundries.

---

## 🌟 Key Capabilities & Features

### 1. Customer Public Portal
- **Indicative Rate Catalog**: Real-time prices for Paper & OCC, Ferrous & Non-Ferrous Metals, and Recyclable Polymers (PET, HDPE, LDPE) with quality terms and mandatory inspection disclaimers.
- **Interactive Payout Calculator**: Dynamic contribution and payout estimator based on scrap grade and estimated weight.
- **Service Area Validation**: Doorstep collection validated against active Mumbai PIN codes (400051–400099).
- **Multi-Step Pickup Booking**: Booking wizard capturing contact info, generator type (Household, Housing Society, Office, Shop), address, material grade, estimated weight, photo attachments, and time slots.
- **Public & Customer Tracking**: Live status stepper (`Requested → Reviewed → Scheduled → Assigned → In Transit → Collected → Weighed → Completed`).
- **Verifiable Digital Receipts**: Printable, PDF-ready official transaction slips detailing gross, tare, net weight, contamination deductions, and bank/UPI reference numbers.

### 2. Internal Operations & Executive Command Hub
- **Executive KPIs**: Real database-driven metrics for scrap purchased (kg & ₹), yard inventory valuation, wholesale revenue, accounts receivable, pending seller payouts, and operating profit.
- **Pricing & Profitability Engine**: True contribution calculation at the pickup, batch, wholesale lot, and monthly level:
  $$\text{Contribution} = \text{Resale Revenue} - \text{Scrap Purchase Cost} - \text{Transport} - \text{Handling} - \text{Sorting Losses}$$
- **Working Capital & Risk Alerts**: Real-time warnings for overdue buyer invoices, stock aging past 14 days, low margin pickups, and buyer credit limit breaches.
- **Bookings Management**: Filter by status, date, material, and pincode; assign partner drivers and vehicles; schedule and reschedule collections.
- **Fleet & Route Planning**: Driver roster, vehicle payload capacities (Tata Ace, Mahindra Bolero, 3-wheeler tempo), and trip costs.
- **Weighing & Seller Payouts**: Review digital scale measurements, approve payouts via UPI, Bank Transfer, or Cash, and record immutable audit adjustments.
- **Batch Inventory Traceability**: Every collection generates a unique traceable stock batch (`BAT-YYYY-XXXX`). Supports storage bay moves, sorting loss adjustments, and write-offs while strictly preventing negative stock or double-selling.
- **Wholesale Resale Module**: Contract wholesale lots from available batches, record dispatches, issue invoices, and reconcile buyer partial and full payments.
- **Expense Tracking**: Facility rent, sorter wages, fleet diesel, calibration, and consumable packaging.
- **Financial Reports & CSV Export**: 1-click RFC 4180 CSV export for collections, purchases, margins, inventory valuation, and audit logs.

### 3. Mobile Driver Cockpit
- Route sheet of assigned pickups with customer phone numbers and one-tap Google Maps navigation.
- Status update controls (`Mark In Transit`, `Mark Arrived`).
- Digital scale weighing submission: Gross weight, tare weight, contamination deduction, accepted saleable weight, photo evidence attachment, and trip expense logging.

### 4. Restricted Wholesale Buyer Portal
- Dedicated interface for industrial buyers (paper mills, smelting foundries) to review allocated lots, track outgoing dispatches, inspect invoices, and track outstanding balances without cross-buyer visibility.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts
- **Backend**: Node.js, Express, TypeScript, Zod, JWT, bcryptjs, Helmet, Morgan
- **Database**: SQLite with Prisma ORM (zero-config, high performance, fully relational; seamlessly swappable to PostgreSQL via `.env`)
- **Testing**: Vitest, Supertest

---

## 🚀 Quick Start & Setup

### Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)

### 1. Install & Initialize Everything
From the project root:
```bash
# Setup both backend (DB push, seed) and frontend packages
npm run setup
```

Or manually:
```bash
# 1. Setup Backend
cd server
npm install
npm run db:setup
cd ..

# 2. Setup Frontend
cd client
npm install
cd ..
```

### 2. Run Development Server
```bash
# Runs both backend API (port 5000) and frontend (port 3000) concurrently
npm run dev
```

Visit the application in your browser:
- **Frontend App**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:5000/api](http://localhost:5000/api)
- **Health Check**: [http://localhost:5000/health](http://localhost:5000/health)

### 3. Run Automated Tests
```bash
npm run test
```

---

## 👥 Demo Role Credentials & Testing

The application includes a **Quick Role Switcher bar** at the very top of every screen to let you instantly switch between all 5 roles with a single click:

| Role | Email | Password | Primary Interface |
| :--- | :--- | :--- | :--- |
| **Owner / Admin** | `admin@kudha.in` | `admin123` | Operations Command Hub (`/operations`) |
| **Operations Staff**| `ops@kudha.in` | `ops123` | Booking & Fleet Management (`/operations`) |
| **Partner Driver** | `driver1@kudha.in` | `driver123` | Mobile Driver Cockpit (`/driver`) |
| **Customer** | `customer1@gmail.com` | `customer123` | Customer Portal & Receipts (`/customer/dashboard`) |
| **Wholesale Buyer** | `buyer1@mumbairecyclers.com`| `buyer123` | Wholesale Buyer Portal (`/buyer/portal`) |

---

## 📦 Database Entities & Schema

```
User (1) ──────── (1) Customer / Driver / WholesaleBuyer
  │
  ├────── (N) PickupRequest (KUD-YYYY-XXXX)
  │              │
  │              ├────── (1) WeighingRecord (Gross, Tare, Contamination, Net)
  │              ├────── (1) SellerPayment (RCP-YYYY-XXXX) ── (N) PaymentAdjustment
  │              ├────── (1) StockBatch (BAT-YYYY-XXXX) ───── (N) StockMovement
  │              └────── (N) PickupStatusHistory
  │
  ├────── (N) Route (RT-MUM-YYYY-XXX) ── (N) Vehicle (MH-XX)
  ├────── (N) WholesaleLot (LOT-YYYY-XXXX) ── (1) WholesaleSale (SO-YYYY-XXXX)
  │                                                  │
  │                                                  ├────── (1) DispatchRecord
  │                                                  └────── (1) Invoice ── (N) BuyerPayment
  ├────── (N) Expense (Facility Rent, Sorter Wages, Fleet Diesel)
  └────── (N) AuditLog (State diffs, Actor, Timestamp)
```

---

## 🛡️ Security & Reliability Best Practices
- **Password Hashing**: Salted `bcryptjs` hashing.
- **RBAC Enforcement**: Middleware verified server-side on every protected endpoint.
- **Negative Stock & Double-Sell Protection**: Transactional inventory reservation during wholesale lot creation.
- **Financial Immutability**: Corrections recorded via `PaymentAdjustment` rather than silent database overwrites.
- **Input Sanitization**: Strict schema validation via `zod`.
