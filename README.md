# Teveni Go

Online shop for **Teveni Go** chocolates from Rosario, Batangas, with an admin panel for managing orders, products, inventory and website content.
Enjoy the convenience of having your favorite chocolates just around the corner! Whenever cravings strike, Teveni Go makes it easy to satisfy your sweet tooth without traveling far. Making your life sweeter, one chocolate at a time.

> Status: in development (Phase 1: MVP)

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite + Tailwind CSS *(coming soon)* |
| Backend | Node.js 22 + Express 5 |
| Database | MongoDB Atlas + Mongoose |
| Validation | Zod |
| Security | Helmet, CORS, bcrypt, JWT in httpOnly cookies *(auth coming soon)* |

---

## Project structure

```
teveni-go/
├── docs/                 ERD and folder structure (PDF)
├── server/               Node.js + Express API
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── server.js         connects to the database, then starts the server
│       ├── app.js            middleware and routes
│       ├── config/           environment variables and database connection
│       ├── constants/        business rules (order status flow, roles)
│       ├── models/           Mongoose models (one per collection)
│       ├── validators/       Zod schemas for request bodies
│       ├── middleware/       errors, auth, validation, rate limits, uploads
│       ├── services/         business logic (orders, stock, notifications)
│       ├── controllers/      read the request, call a service, send the response
│       ├── routes/           API endpoints
│       ├── utils/            small helpers
│       └── scripts/          seed data
└── client/               React app (coming soon)
```

Request flow:

```
client/api → routes → middleware → controllers → services → models → MongoDB
```

See [`docs/`](docs/) for the full ERD and folder structure.

---

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) **22 or later** (uses the built-in `--env-file` and `--watch` flags)
- [Git](https://git-scm.com/)
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/teveni-go.git
cd teveni-go
```

### 2. Install server dependencies

```bash
cd server
npm install
```

### 3. Set up environment variables

Copy the example file and fill in your values:

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | `development`, `production` or `test` | `development` |
| `PORT` | Port for the API server | `5000` |
| `MONGO_URI` | MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/teveni-go` |
| `CLIENT_URL` | Frontend URL allowed by CORS | `http://localhost:5173` |

> ⚠️ Never commit `.env`. It is listed in `.gitignore`.

The server checks these variables on startup and stops with a clear message if any are missing or invalid.

### 4. Run the server

```bash
npm run dev
```

You should see:

```
MongoDB connected: ...
Teveni Go API running on http://localhost:5000
```

---

## Scripts

Run these inside the `server/` folder.

| Command | Description |
|---|---|
| `npm run dev` | Start the server and restart it automatically on file changes |
| `npm start` | Start the server for production |

---

## API endpoints

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/health` | Check if the API is running | Public |
| GET | `/products` | List visible products (`?bestSeller=true` for best sellers) | Public |
| GET | `/products/:slug` | Get one visible product by its slug | Public |

All successful responses use this shape:

```json
{ "data": ... }
```

All errors use this shape:

```json
{ "message": "Product not found" }
```

---

## Business rules

- **Order status flow:** `Pending → Paid → Packing → Shipped → Delivered`
- Orders can be cancelled from **Pending, Paid, Packing and Shipped** (Teveni Go delivers its own orders). When a shipped order is cancelled, the admin chooses whether the items go back to stock.
- **Prices, totals and stock are always computed on the server.** The client never sends prices.
- Order items keep a **snapshot** of the product name and price at the time of purchase.
- Stock is checked and decreased in **one database step** to prevent overselling.
- Every stock change is recorded in **stock movements** (inventory history).
- Customer reviews are shown only after an admin **approves** them.
- Hidden products are never returned by the public API.

---

## Git workflow

### Branches

- `main` always works.
- Create a new branch for every feature or fix:

```bash
git switch -c feature/category
# ...code...
git add .
git commit -m "feat: add category model and routes"
git push -u origin feature/category
```

- Open a pull request on GitHub, review your changes, then merge.

### Commit messages ([Conventional Commits](https://www.conventionalcommits.org/))

| Type | Use for | Example |
|---|---|---|
| `feat` | New feature | `feat: add category model and routes` |
| `fix` | Bug fix | `fix: return 404 when product slug is not found` |
| `refactor` | Code change without new features | `refactor: move routes to separate files` |
| `chore` | Setup, packages, config | `chore: add helmet and cors` |
| `docs` | Documentation | `docs: add ERD pdf` |

---

## Code style

| What | Rule | Example |
|---|---|---|
| Functions | camelCase arrow functions | `const listProducts = async (req, res) => {}` |
| Models and React components | PascalCase | `Product.js`, `ProductCard.jsx` |
| Routes, controllers, services | `name.type.js` | `order.service.js` |
| Constants | UPPER_SNAKE_CASE | `NEXT_STATUS` |
| Server imports | always end with `.js` | `import app from "./app.js"` |

---

## Roadmap

### Phase 1: MVP

- [x] Server setup (Express, MongoDB, error handling, environment validation)
- [x] Public product API
- [ ] Categories
- [ ] Admin login (bcrypt + JWT in httpOnly cookie)
- [ ] Admin product management (add, edit, hide, photos)
- [ ] Place order (server-side totals, stock check, transaction)
- [ ] Admin order management (status updates, payment confirmation, cancel)
- [ ] Inventory (stock movements, low-stock alerts)
- [ ] New-order notifications
- [ ] React storefront (Home, Shop, Product, Cart, Checkout)
- [ ] React admin panel (Dashboard, Orders, Products, Inventory, Website content)
- [ ] Deployment

### Phase 2

- [ ] Promo codes
- [ ] Customer reviews with admin approval
- [ ] Website content editor (draft and publish)
- [ ] Customer accounts and order tracking

### Phase 3

- [ ] Payment gateway (GCash, Maya, cards)
- [ ] Sales reports
- [ ] Inventory batches and expiry tracking

---

## License

Private project. All rights reserved © 2026 Teveni Go.
