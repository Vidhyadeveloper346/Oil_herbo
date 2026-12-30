# NATURORA Deployment & Setup Guide

## Architecture
- **Frontend**: React 19, Vite, React Router, Tailwind CSS (English & Tamil).
- **Backend**: Node.js, Express 4 (`server.ts`), REST API under `/api/*`.
- **Database**: MongoDB with Mongoose (`Users`, `Products`, `ProductPackages`, `MarketPrices`, `Carts`, `Orders`, `Payments`, `ContactMessages`, `PriceHistory`, `StoreSettings`).
  - When `MONGODB_URI` is not set, the backend automatically uses a persistent local JSON repository (`data/naturora-store.json`) so the app runs immediately in preview/development.
- **Auth**: JWT + bcrypt password hashing. Tokens are held in memory and optionally sent via `HttpOnly; SameSite=None; Partitioned` cookies.

## Environment Variables (Free-Tier Friendly)
Copy `.env.example` to `.env` or add secrets in your hosting platform's Environment Variables panel:

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Recommended | MongoDB Atlas M0 (Free) connection string |
| `JWT_SECRET` | Recommended | Strong random string for signing JWTs |
| `ADMIN_INITIAL_EMAIL` | Optional | Initial admin account email |
| `ADMIN_INITIAL_PASSWORD` | Optional | Initial admin password (overrides first-run admin setup claim) |
| `DATA_GOV_IN_API_KEY` | Optional | Free API key from `data.gov.in` for live AGMARKNET mandi quotes |
| `DATA_GOV_IN_RESOURCE_ID` | Optional | Defaults to `9ef84268-d588-465a-a308-a864a43d0070` |
| `RAZORPAY_KEY_ID` | Optional | Razorpay Test/Live Key ID |
| `RAZORPAY_KEY_SECRET` | Optional | Razorpay Test/Live Key Secret |
| `DELIVERY_CHARGE_INR` | Optional | Defaults to `60` |
| `FREE_DELIVERY_THRESHOLD_INR` | Optional | Defaults to `1200` |

## Free Database Setup (MongoDB Atlas M0)
1. Create a free account at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create an **M0 Free** cluster.
3. Add a database user and password under **Database Access**.
4. Allow network access (`0.0.0.0/0` for cloud hosts with changing IPs).
5. Copy the connection string into `MONGODB_URI`.

## Live Market Reference Price Setup (Free)
1. Register for a free account at [data.gov.in](https://data.gov.in).
2. Copy your OGD API key from your profile dashboard into `DATA_GOV_IN_API_KEY`.
3. Confirm the active AGMARKNET daily commodity price resource ID and set `DATA_GOV_IN_RESOURCE_ID` if rotated.
4. Click **Sync Live Feed** in **Admin Dashboard → Market Prices**.
   - Live quotes are converted from `INR / Quintal (100 kg)` to `INR / Litre` using each oil's density.
   - If the API key is absent or a feed fails, NATURORA never fabricates live prices—it displays `Unavailable` or the last verified / admin-entered manual reference.

## Build & Start Commands
- Install dependencies: `npm install`
- Development server: `npm run dev`
- Production build: `npm run build`
- Production start: `npm start`
