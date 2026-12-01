# PurelyProducts

**A full-stack e-commerce marketplace with intelligent product discovery and role-based order fulfilment.**

[![Live demo](https://img.shields.io/badge/Live-Demo-087fac)](https://purelyproducts.onrender.com)
[![React](https://img.shields.io/badge/Frontend-React-61dafb)](https://react.dev/)
[![Express](https://img.shields.io/badge/Backend-Express-333333)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB-47a248)](https://www.mongodb.com/)

[Explore the live application](https://purelyproducts.onrender.com/product) · [Source code](https://github.com/MAHESH549990/PurelyProducts)

> Academic and portfolio project. Checkout is simulated; no real payment is collected.

## Contents

- [Project overview](#project-overview)
- [Features by role](#features-by-role)
- [System architecture](#system-architecture)
- [Intelligent shopping](#intelligent-shopping)
- [Checkout and business rules](#checkout-and-business-rules)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [API reference](#api-reference)
- [Deployment and costs](#deployment-and-costs)
- [Security and limitations](#security-and-limitations)
- [Testing and troubleshooting](#testing-and-troubleshooting)
- [Development roadmap](#development-roadmap)
- [Contributors](#contributors)

## Project overview

PurelyProducts demonstrates the complete journey of an online retail order: discovering products, maintaining a cart, completing demo checkout, reviewing orders in an administrative workspace, assigning a delivery partner and recording delivery completion.

The project brings together a React storefront, an Express application, persistent MongoDB data, role-based access, bilingual shopping assistance and a rule-based recommendation engine. Its objective is to demonstrate practical full-stack engineering and retail operations without requiring a real payment gateway.

## Features by role

| Customer | Administrator | Delivery partner |
| --- | --- | --- |
| Browse, search and review products | Manage products, prices and inventory | View assigned orders |
| Manage cart and saved addresses | Review and confirm orders | Access delivery details |
| Complete simulated checkout | Approve and assign delivery partners | Start and complete deliveries |
| Track orders and submit eligible reviews | Inspect customer and partner records | Review delivery history |
| Receive personalized recommendations | Review estimated profit and stock | View earnings and profile |
| Use English/Hindi shopping assistance | English-only management interface | English/Hindi empty-state support |

Customer language preference is retained locally. Hindi coverage is partial: product translations require populated Hindi fields, and not all pages or messages are translated. Context-specific empty states provide useful next actions when carts, admin queues or delivery lists have no records.

## System architecture

```mermaid
flowchart TD
    C[Customer] --> UI[React and Vite]
    A[Administrator] --> UI
    D[Delivery partner] --> UI
    UI --> API[Express application]
    API --> AUTH[Passport and session middleware]
    API --> SHOP[Catalogue and checkout]
    API --> OPS[Admin and delivery workflows]
    API --> SMART[Assistant and recommendations]
    AUTH --> DB[(MongoDB)]
    SHOP --> DB
    OPS --> DB
    SMART --> DB
    SMART -. Optional .-> AI[Gemini API]
    API -. Image uploads .-> CLOUD[Cloudinary]
    UI -. Optional maps .-> MAP[Mapbox]
```

Express serves the production React bundle and returns JSON page data for client navigation. Authentication uses server-side sessions stored in MongoDB. Mongoose models represent users, products, carts, orders, reviews and delivery-related records.

### Order lifecycle

```mermaid
flowchart LR
    P[Placed] --> C[Confirmed]
    C --> A[Assigned]
    A --> O[Out for delivery]
    O --> D[Delivered]
```

Customers place demo orders; administrators confirm and assign them; delivery partners update their assigned orders. The order model also supports a cancelled status.

## Intelligent shopping

### Recommendation engine

The recommendation system is a weighted, content-based ranking algorithm, not a trained machine-learning model.

| Signal | How it contributes |
| --- | --- |
| Recent searches | Match product names, categories and relevant description terms |
| Cart history and current cart | Identify related products and categories |
| Previous non-cancelled orders | Identify interests from earlier purchases |
| Catalogue rating | Break ranking ties and provide fallback suggestions |

The engine normalizes text, expands selected English, Hindi and Hinglish synonyms, scores relevant products, filters out unavailable products and excludes items already in the current cart or recent orders. It returns up to six suggestions. Signed-in customers without meaningful matching activity receive highly rated available products as a fallback.

### Shopping assistant

The bilingual assistant answers common shopping questions, checks catalogue availability and explains cart and checkout steps. Built-in replies work without a generative AI subscription. An optional Gemini API key enables more conversational replies using relevant catalogue information.

The assistant has request rate limiting and a client-side 15-second response timeout. It is not an autonomous purchasing agent and does not place orders. Users should never enter passwords, card details or private addresses into chat.

## Checkout and business rules

| Rule | Value |
| --- | --- |
| Currency | INR (₹) |
| Free delivery | Product subtotal of ₹299 or more, before discounts |
| Delivery below threshold | ₹35 |
| Multi-item discount | 5% when the order contains at least two units |
| Cart limit | Seven units per product |
| Delivery partner payout | ₹40 per delivered order |
| Payment | Demo only |

Example: two units totalling ₹400 qualify for a ₹20 discount and free delivery, resulting in a ₹380 demo order total.

### Transactional checkout

The server creates a time-limited demo payment session with product price and cost snapshots. On completion, it validates the session, checks the payment ID, verifies cart contents, deducts stock, creates the order and removes the cart in a MongoDB transaction. A failure before commit rolls back the transaction.

The unique payment ID and transaction-level checks are designed to make retries safe. MongoDB must support transactions (Atlas or a replica set/sharded cluster); a standalone MongoDB server is insufficient. Integration and concurrency tests are still required to validate this behaviour.

### Estimated profit

```text
Estimated profit = gross product sales - discounts - product cost
                   + delivery fees - delivery partner payout
```

The report uses checkout-time price and cost snapshots for delivered orders. Orders without complete historical costs are excluded from the profit calculation rather than assigned invented costs. Taxes, returns and operating expenses are not included; this is not a full accounting statement.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, CSS, Bootstrap |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | Passport.js, Express Session, connect-mongo |
| Validation and security | Joi, Helmet, express-rate-limit |
| Image uploads | Multer, Cloudinary |
| Optional services | Gemini API, Mapbox |
| Hosting | Render |

## Repository structure

```text
PurelyProducts/
├── admin/          Administrative routes and operations
├── delivery/       Delivery partner routes and workflows
├── frontend/       React source, page modules and Vite configuration
├── models/         Mongoose schemas
├── public/         Static assets and generated public/app bundle
├── user/           Customer routes, checkout, chat and recommendations
├── utils/          Shared server helpers
├── index.js        Express entry point
├── schema.js       Joi validation schemas
├── package.json    Dependencies and scripts
└── README.md       Project documentation
```

See [frontend page documentation](frontend/src/pages/README.md) for page mapping.

## Getting started

### 1. Prerequisites

- Node.js compatible with the installed Vite version (use Node 22.12+ or a supported newer LTS).
- npm and Git.
- MongoDB Atlas or a transaction-capable MongoDB deployment.
- Cloudinary credentials for image uploads.

### 2. Install dependencies

```bash
git clone https://github.com/MAHESH549990/PurelyProducts.git
cd PurelyProducts
npm install
```

### 3. Configure environment variables

Create a private `.env` file in the project root. Do not commit credentials.

```dotenv
PORT=8080
ATLAS_URL=your_mongodb_connection_string
SECRET=your_long_random_session_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

ADMIN_NAME=your_admin_username
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_admin_password
ADMIN_SETUP_TOKEN=your_private_bootstrap_token

GEMINI_API_KEY=your_optional_gemini_api_key
MAP_TOKEN=your_optional_mapbox_public_token
```

`SESSION_SECRET` is an alternative to `SECRET`. Gemini and Mapbox are optional. The admin bootstrap endpoint requires the private token in the `x-admin-setup-token` header.

### 4. Build and run

```bash
npm run build
npm start
```

Open [http://localhost:8080](http://localhost:8080). For frontend development, run `npm run dev` in a separate terminal alongside Express.

## API reference

Selected routes; protected operations require the appropriate session and role.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/products` | Read catalogue data |
| GET | `/api/notices` | Retrieve flash notices |
| POST | `/api/chat` | Ask the shopping assistant |
| GET | `/api/recommendations` | Retrieve customer recommendations |
| POST | `/api/recommendations/search` | Record a customer search |
| POST | `/product/:id/cart` | Add a product to the cart |
| DELETE | `/product/cart/:id` | Remove a product from the cart |
| POST | `/product/cart/payment-session` | Start demo checkout |
| POST | `/product/cart/payment/complete` | Complete demo checkout |

## Deployment and costs

The application is deployed on [Render](https://purelyproducts.onrender.com).

| Render setting | Value |
| --- | --- |
| Branch | `main` |
| Build command | `npm ci && npm run build` (requires committed lockfile) |
| Start command | `npm start` |
| Environment | Configure private variables in Render settings |

The build produces `public/app`. Do not deploy a stale frontend bundle. After deployment, verify the catalogue, sign-in, checkout and role-specific pages.

Free or quota-limited hosting, database and image services may be sufficient for academic use. Provider quotas, availability and pricing can change. Gemini and Mapbox are optional; no real payment gateway or mandatory paid AI service is required. Production usage may require paid infrastructure, backups and monitoring.

## Security and limitations

Existing protections include server-side role and ownership checks, Joi validation, Helmet headers, request body limits, authentication rate limiting, HTTP-only session cookies and origin checking for mutating requests. Sessions use a rolling 14-day lifetime. Product cost fields are excluded from normal customer queries.

These controls do not constitute a completed security audit. Full CSRF coverage, password recovery, unique-cart enforcement, privacy review and transaction concurrency testing need further work. Never publish environment secrets or real payment information.

## Testing and troubleshooting

The current `npm test` script is a placeholder, not a passing automated test suite.

Before releasing changes, verify:

- [ ] Production frontend builds successfully.
- [ ] Customer login, logout, cart and checkout work.
- [ ] Failed checkout leaves stock and cart consistent.
- [ ] Repeated checkout requests do not create duplicate orders.
- [ ] Admin can confirm and assign orders; unauthorized users cannot.
- [ ] Delivery partners see only their assigned work and can complete delivery.
- [ ] Empty states, Hindi preference and mobile layouts render correctly.
- [ ] Assistant and recommendations return relevant catalogue information.

| Problem | What to check |
| --- | --- |
| MongoDB authentication or SRV errors | Atlas credentials, network access, DNS and URL-encoded password |
| Transaction errors | Replica set or supported Atlas deployment |
| Missing frontend changes | Render build logs, correct branch, rebuild and browser refresh |
| Missing images | Cloudinary configuration and upload logs |
| Missing recommendations | Signed-in customer, available catalogue and relevant activity |
| Missing AI-generated replies | Optional Gemini key and provider availability |
| Missing map | Mapbox token and saved address |

## Development roadmap

Planned work is distinguished from existing functionality:

- Complete customer and delivery localization, including product translation management.
- Expand responsive testing and remove duplicated styles.
- Strengthen authentication, CSRF protection, cart uniqueness and automated tests.
- Add wishlist, address selection, cart editing and downloadable invoices.
- Expand admin analytics, audit logs, reporting and configurable business rules.
- Improve delivery filters, status history and confirmation workflows.
- Improve recommendation diversity and assistant conversation context.

## Contributors

| Name | GitHub |
| --- | --- |
| Mahesh Bhatt | [@MAHESH549990](https://github.com/MAHESH549990) |
| Rohit Singh | [@rsr200600](https://github.com/rsr200600) |
| Bhawesh Panda | [@Bhawesh0018](https://github.com/Bhawesh0018) |
| Shubham Bisht | [@Shubham649-tech](https://github.com/Shubham649-tech) |

---

Built as a collaborative full-stack academic project. [Live application](https://purelyproducts.onrender.com) · [Repository](https://github.com/MAHESH549990/PurelyProducts)
