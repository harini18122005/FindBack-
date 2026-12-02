# FindBack – Smart Campus Lost & Found Recovery Platform

## Project Overview

**FindBack** is a centralized campus lost-and-found recovery platform connecting students who lose belongings with students or campus staff who find them. It replaces scattered group chats and informal enquiries with structured item reporting, keyword/location filtering, potential match suggestions, privacy-preserving ownership claim verification, and handover tracking.

---

## Problem Statement

Students frequently lose everyday belongings on campus—including ID cards, wallets, water bottles, books, keys, and electronic accessories. Traditional recovery through WhatsApp groups, word of mouth, and manual enquiries is fragmented and time-consuming, with no structured way to verify ownership claims or track item returns.

---

## Implemented MVP Features

All core MVP features below are implemented and connected to MongoDB:

- **Responsive Homepage & Navigation:** Mobile-friendly navigation bar, quick-action entry points, recent campus listings feed, workflow overview, and live API/database status indicator.
- **Report Lost & Found Items:** Validated forms for reporting lost or found belongings with item name, category, campus location, date, public description, optional image URL, and separate private identifying details.
- **MongoDB Persistence:** Lost/found reports, ownership claims, and handover timestamps are persisted in MongoDB via Mongoose schemas (`Item` and `Claim`).
- **Browse, Search & Filter Listings:** Keyword search across item names and descriptions, combined with type (`All` / `Lost` / `Found`), category, and campus location filters plus a one-click clear-filters action.
- **Potential Item Matching:** Rule-based matching between opposite-type (`lost` ↔ `found`) open reports using shared category, keyword overlap, and campus location similarity, shown with match scores and reasons on the item detail page.
- **Ownership Claim Submission:** Users can submit ownership claims with their name, contact information, and ownership explanation. Claims always start as `Pending` and are never automatically rejected on detail mismatches.
- **Manual Finder Claim Review:** Item reporters receive a unique **Finder Review Code** upon submission to unlock private item details and manually inspect claims, view claimant contact info, and mark claims as `Approved` or `Rejected` (with an optional rejection reason).
- **Return & Handover Tracking:** Clear item status badges (`Open`, `Claimed`, `Returned`). After a claim is approved, the finder confirms physical handover using their review code to record the handover timestamp and mark the item as `Returned`; claimants can also confirm receipt of an approved item.

---

## Privacy and Verification

- **No Public Exposure of Private Details:** Private identifying details, finder review codes, and claimant contact information are excluded from public listings, search results, and public item detail responses.
- **Scoped Claim Review Access:** Private identifying details and claimant contact fields are returned only to the finder when unlocked with the item's review code.
- **Manual Verification:** Mismatches never auto-reject claims; finders review claims manually and verify ownership physically during handover.

---

## Technology Stack

- **Frontend:** React 19, Vite, React Router, Tailwind CSS v4
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose ODM
- **Deployment Config:** Netlify (`netlify.toml`, `client/public/_redirects`), Render (`render.yaml`)
- **Version Control:** Git and GitHub

---

## Project Structure

```text
FindBack/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── public/_redirects    # Netlify SPA fallback rule
│   ├── src/
│   │   ├── components/      # Navbar, Footer, ItemCard, ItemStatusBadge, ReportItemForm
│   │   ├── constants/       # Shared categories and campus locations
│   │   ├── pages/           # HomePage, BrowsePage, ReportPage, ItemDetailPage
│   │   └── services/        # API client wrapper
│   └── .env.example
├── server/                  # Node.js + Express + MongoDB backend
│   ├── src/
│   │   ├── config/          # MongoDB connection helper
│   │   ├── models/          # Mongoose Item and Claim models
│   │   ├── routes/          # /api/items and /api/claims endpoints
│   │   └── utils/           # Potential matching rules
│   ├── tests/               # Node built-in end-to-end API tests
│   └── .env.example
├── netlify.toml             # Netlify build and SPA redirect configuration
└── render.yaml              # Render web service configuration
```

---

## Local Setup & Environment Variables

### Prerequisites

- Node.js `v18+` (tested with `v22.18.0`)
- Running MongoDB instance (local MongoDB or MongoDB Atlas)

### 1. Configure Environment Variables

**Backend (`server/.env`):** Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/findback
CLIENT_URL=http://localhost:5173
```

**Frontend (`client/.env`):** Copy `client/.env.example` to `client/.env` (optional for local defaults):

```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install & Run

```bash
# Start backend
cd server
npm install
npm run dev

# Start frontend (in a second terminal)
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and backend runs at `http://localhost:5000`.

### 3. Run Tests & Production Build

```bash
# Backend end-to-end API tests (requires running MongoDB)
cd server
npm test

# Frontend production build
cd client
npm run build
```

### 4. Local Mentor Demo Data (Optional)

```bash
# Seed local sample lost/found items and pending claims (never run in production)
cd server
npm run seed:demo

# Remove only the seeded demo records
npm run seed:demo:clean
```

---

## API Overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service and MongoDB connection status |
| `GET` | `/api/items` | List/search/filter public items (`type`, `category`, `location`, `search`) |
| `POST` | `/api/items` | Create lost/found report (returns public item + one-time `reviewCode`) |
| `GET` | `/api/items/:id` | Public item details, claim summary counts, and potential matches |
| `POST` | `/api/items/:id/claims` | Submit an ownership claim (`Pending`) |
| `GET` | `/api/items/:id/claims` | Finder claim review + private details (requires `x-review-code`) |
| `POST` | `/api/items/:id/handover` | Confirm physical handover and mark item `Returned` (requires `x-review-code`) |
| `PATCH` | `/api/claims/:claimId` | Approve or reject a claim (requires `x-review-code`) |
| `GET` | `/api/claims/:claimId/status` | Public status check (`Pending`, `Approved`, `Rejected`) |
| `POST` | `/api/claims/:claimId/confirm-receipt` | Claimant receipt confirmation for an approved claim |

---

## Deployment Guide (Render + Netlify + MongoDB Atlas)

> **Important:** A publicly deployed backend on Render **cannot** connect to `mongodb://127.0.0.1:27017`. You must configure a **MongoDB Atlas** cluster before deploying.

### Step 1: Configure MongoDB Atlas

1. Create a free cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write permissions.
3. In **Network Access**, allow access from Render (`0.0.0.0/0` for dynamic Render IPs, or Render's outbound IPs).
4. Copy the SRV connection string:
   `mongodb+srv://<username>:<password>@<cluster-url>/findback?retryWrites=true&w=majority`

### Step 2: Deploy Backend on Render

1. Push your repository to GitHub.
2. In [Render](https://render.com), create a **New Web Service** (or Blueprint using `render.yaml`) connected to this repository:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Set Environment Variables in Render:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your MongoDB Atlas connection string>`
   - `CLIENT_URL=<your Netlify site URL, e.g. https://your-app.netlify.app>`
4. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `"database": "connected"`.

### Step 3: Deploy Frontend on Netlify

1. In [Netlify](https://netlify.com), import the GitHub repository (`netlify.toml` and `client/public/_redirects` are already configured):
   - **Base directory:** `client`
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
2. Add Environment Variable in Netlify:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
3. Deploy and confirm `CLIENT_URL` on Render matches your live Netlify origin.

---

## Future Enhancements

The following capabilities are planned beyond the current MVP:

- Campus user authentication / SSO instead of per-item review codes
- Real-time notifications when potential matches or claim decisions occur
- Direct image file uploads to cloud object storage
- Campus administrator dashboard for moderation and recovery analytics

---

## Hackathon Details

- **Event:** SolveX Hackathon 2026 – Kalvium BuildReal
- **Participation:** Individual / Solo
- **Team Name:** ReclaimX
- **Repository:** [https://github.com/harini18122005/FindBack-.git](https://github.com/harini18122005/FindBack-.git)
