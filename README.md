# Teveni Go

Online shop for **Teveni Go** chocolates from Rosario, Batangas, with an admin panel for managing orders, products, inventory and website content.

> Status: Phase 1 (MVP) complete, not yet deployed.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite + Tailwind CSS 4 + React Router + TanStack Query |
| Backend | Node.js 22 + Express 5 |
| Database | MongoDB Atlas (replica set, for transactions) + Mongoose |
| Validation | Zod (backend) |
| Security | Helmet, CORS, bcrypt, JWT in httpOnly cookies, rate limits |
| Images | Cloudinary |
| Email | Nodemailer (optional new-order emails) |
| Tests | Vitest + Supertest + mongodb-memory-server |

---

## Project structure

```
teveni-go/
├── server/               Node.js + Express API
│   ├── src/
│   │   ├── config/       environment variables and database connection
│   │   ├── constants/    business rules (order status flow, roles, defaults)
│   │   ├── models/       Mongoose models
│   │   ├── validators/   Zod schemas
│   │   ├── middleware/   auth, validation, errors, rate limits, uploads
│   │   ├── services/     business logic
│   │   ├── controllers/  request → service → response
│   │   ├── routes/       API endpoints (public and /admin)
│   │   └── scripts/      createAdmin
│   └── tests/            unit and integration tests
└── front-end/            React app
    └── src/
        ├── lib/          API client, cart, query hooks, formatting
        ├── components/   ui/, store/, admin/
        └── pages/        store/ (customers) and admin/ (admin panel)
```

---

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) **22 or later**
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A free [Cloudinary](https://cloudinary.com/) account

### 1. Backend

```bash
cd server
npm install
copy .env.example .env      # Windows (macOS/Linux: cp .env.example .env)
```

Fill in `.env`. The server checks every variable on startup and stops with a clear message if one is missing.

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `CLIENT_URL` | Frontend URL, e.g. `http://localhost:5173` |
| `JWT_SECRET` | At least 32 random characters |
| `CLOUDINARY_*` | From your Cloudinary dashboard |
| `SMTP_*`, `NOTIFY_EMAIL` | Optional. Leave empty to turn off new-order emails |

Create the first owner account, then start the API:

```bash
npm run create-admin
npm run dev
```

### 2. Frontend

In a second terminal:

```bash
cd front-end
npm install
npm run dev
```

Open **http://localhost:5173** for the shop and **http://localhost:5173/admin** for the admin panel.
In development, Vite forwards `/api` to `http://localhost:5000`, so the login cookie works without extra setup.

### 3. First setup in the admin panel

1. **Categories** → add at least one category
2. **Products** → add products, options (flavor, size, price) and photos
3. **Inventory** → **Restock** each option to add stock
4. **Settings** → delivery fee, GCash name, number and QR, store info, home page text
5. **Users** → add an admin account for whoever helps run the shop

---

## Scripts

| Folder | Command | Description |
|---|---|---|
| `server/` | `npm run dev` | API with auto-restart |
| `server/` | `npm run test:run` | Run all tests once |
| `server/` | `npm run lint` | ESLint |
| `server/` | `npm run create-admin` | Create an owner or admin account |
| `front-end/` | `npm run dev` | React app with hot reload |
| `front-end/` | `npm run build` | Production build in `dist/` |
| `front-end/` | `npm run lint` | ESLint |

---

## API overview

Base URL: `/api`. Success: `{ "data": ... }`. Errors: `{ "message": "...", "details"?: { field: ["..."] } }`.

| Area | Endpoints | Access |
|---|---|---|
| Shop | `GET /products`, `GET /products/:slug`, `GET /categories`, `GET /settings` | Public |
| Orders | `POST /orders`, `POST /orders/track` | Public (rate limited) |
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/password` | Login |
| Admin | `/admin/dashboard`, `/admin/orders`, `/admin/products`, `/admin/inventory`, `/admin/categories`, `/admin/settings` | Admin |
| Owner | `/admin/users`, settings changes, deletes, refunds | Owner |

---

## Business rules

- Order status: `pending → confirmed → shipped (out for delivery / ready for pickup) → delivered`. Cancel is allowed up to `shipped`, with a reason, and returns the stock.
- GCash orders must be marked **paid** before they can be confirmed. Cash orders become paid when delivered.
- **Prices, totals and delivery fees are computed on the server.** The client never sends prices.
- Stock is checked and decreased in one database step, inside a transaction, so the last piece can't be sold twice.
- Every stock change is recorded in **stock movements**, with who made it and why.
- Customers track orders with **order number + phone**. The tracking page hides private details.

---

## Deployment (Render)

In production, **one Node server** serves the API, Socket.IO and the built React site from the same domain. Login cookies and live updates work without any CORS setup. The setup lives in `render.yaml`.

### Before the first deploy

1. **MongoDB Atlas**
   - **Network Access**: add `0.0.0.0/0` so Render can connect.
   - Use a separate database for the live shop, for example `.../teveni-go-prod?...` in `MONGO_URI`, so test data stays out.
2. **GitHub**: push the latest code. Never push `.env` (`.gitignore` already blocks it).

### Create the service

1. On Render: **New → Blueprint**, then pick this GitHub repo. Render reads `render.yaml`.
2. Fill in the values it asks for. Use the same values as `server/.env`, except:
   - `MONGO_URI`: the production database
   - `CLIENT_URL`: the site address, for example `https://teveni-go.onrender.com`, with no slash at the end
3. Wait for the build. Then open `https://<your-service>.onrender.com/api/health`.
4. Check the `ip` in that response. It should match your own IP, which you can see at https://api.ipify.org. If it doesn't, change `TRUST_PROXY` in Render's **Environment** tab, trying 2 or 4, until it matches. The login and order rate limits depend on this value.

`JWT_SECRET` is generated by Render. Email notifications are optional: add the `SMTP_*`, `MAIL_FROM` and `NOTIFY_EMAIL` variables in **Environment** if needed.

### First owner account

The live database starts empty. On your computer, temporarily set `MONGO_URI` in `server/.env` to the production database, run `npm run create-admin`, and then change it back.

### Updating the live site

Push to GitHub. Render rebuilds and redeploys automatically.

### Free vs Starter

`plan: free` sleeps after 15 minutes without visitors, and the next visit waits about a minute. Change it to `starter` in `render.yaml`, or in the Render dashboard, to keep the shop always on.

---

## Roadmap

### Phase 1: MVP

- [x] Backend: auth, products, photos, categories, orders, inventory, tracking, settings, dashboard, users, email notifications
- [x] React storefront (Home, Shop, Product, Cart, Checkout, Tracking)
- [x] React admin panel (Dashboard, Orders, Products, Inventory, Categories, Settings, Users)
- [x] Deployment (Render)

### Phase 2

- [ ] Customer reviews with admin approval
- [ ] Promo codes
- [ ] Sales reports (CSV export)

### Phase 3

- [ ] GCash payment gateway (PayMongo or Xendit)
- [ ] Inventory batches (per-batch expiry)

---

## License

Private project. All rights reserved © 2026 Teveni Go.
