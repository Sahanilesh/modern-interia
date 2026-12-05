# Modern Interia

**Transforming Spaces. Creating Experiences.**

Website for Modern Interia, a premium interior design and contracting business in Mumbai, Maharashtra, India. It is built on the MERN stack (MongoDB, Express, React, Node.js).

> **Status: Phase 3A complete (admin foundation and dashboard).**
> - Phase 1 delivered the foundation and secure single-admin authentication.
> - Phase 2 added the full public website: Home, About, Services, Projects, Gallery and Contact.
> - Phase 3A added server-side session revocation, a protected `/api/admin` router, request validation and the admin dashboard shell with a real Overview page.
> - Coming next: projects, gallery, services, enquiries, testimonials and settings management (see the Roadmap below).

---

## Tech stack

| Layer    | Tools |
| -------- | ----- |
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios, React Hook Form, Lucide React |
| Backend  | Node.js, Express 5, MongoDB Atlas + Mongoose 9, JWT, bcrypt, zod (request validation), Helmet, CORS, express-rate-limit, cookie-parser, morgan |
| Tests    | Node's built-in test runner, Supertest, mongodb-memory-server (a throwaway local MongoDB, so tests never touch Atlas) |

Everything uses ES Modules (`import`/`export`).

## Folder structure

```
ModernInteria/
├── package.json            # convenience scripts only (no dependencies)
├── client/                 # React frontend (Vite)
│   ├── public/             # static files (favicon)
│   ├── src/
│   │   ├── assets/         # local images/fonts (real project photos later)
│   │   ├── components/
│   │   │   ├── admin/      # AdminSidebar, AdminMobileNav, AdminTopbar, AdminPageHeader
│   │   │   ├── common/     # Loader, ErrorFallback, ErrorBoundary, Logo, ResponsiveImage, PageHero,
│   │   │   │               # SectionHeading, CtaBanner, Reveal, FilterBar, SampleBadge, InspirationNotice, ScrollManager
│   │   │   ├── layout/     # Header, MobileMenu, Footer, WhatsAppButton
│   │   │   ├── home/       # HomeHero, HomeIntro, ServicesPreview, FeaturedProjects, WhyChooseUs, ProcessSteps
│   │   │   ├── services/   # ServiceDetail
│   │   │   ├── projects/   # ProjectCard
│   │   │   ├── gallery/    # GalleryGrid, Lightbox
│   │   │   └── contact/    # ContactForm, ContactDetails
│   │   ├── config/         # site.js (business details, nav, feature flags), adminNav.js (dashboard sections)
│   │   ├── context/        # AuthContext (who is logged in, signs out on 401)
│   │   ├── data/           # services.js, projects.js, gallery.js, company.js (website content)
│   │   ├── hooks/          # useAuth, useAsyncData, usePageMeta, useCategoryFilter, useFocusTrap, useBodyScrollLock
│   │   ├── layouts/        # MainLayout (public), AdminLayout (auth state), AdminDashboardLayout (dashboard shell)
│   │   ├── pages/          # Home, About, Services, Projects, Gallery, Contact, NotFound,
│   │   │                   # admin/ (AdminLoginPage, AdminOverviewPage, AdminComingSoonPage)
│   │   ├── routes/         # AppRoutes, ProtectedRoute
│   │   ├── services/       # api.js (Axios), authService, adminService, healthService, enquiryService
│   │   ├── utils/          # contactLinks.js (tel/mailto/WhatsApp), images.js (responsive image URLs)
│   │   ├── App.jsx
│   │   ├── index.css       # Tailwind + brand design tokens
│   │   └── main.jsx
│   ├── IMAGE_CREDITS.md    # source and licence of every placeholder photo
│   ├── .env.example
│   └── vite.config.js
└── server/                 # Express API
    ├── src/
    │   ├── config/         # env.js (loads & validates .env), db.js (Mongoose)
    │   ├── controllers/    # authController, healthController, admin/overviewController
    │   ├── middleware/     # requireAdmin, rateLimiters, validate, verifyOrigin, notFound, errorHandler
    │   ├── models/         # Admin
    │   ├── routes/         # /api/health, /api/auth, admin/ (/api/admin/*, protected once at router level)
    │   ├── scripts/        # initAdmin.js (creates the single admin)
    │   ├── services/       # authService, passwordService (bcrypt), tokenService (JWT)
    │   ├── validation/     # zod schemas: common.js (ids, pagination, sort), authSchemas.js
    │   ├── utils/          # AppError, authCookie, logger, validators
    │   ├── app.js          # builds the Express app (no network/DB side effects)
    │   └── server.js       # connects DB, starts HTTP server, graceful shutdown
    ├── tests/              # automated API + init-script tests
    └── .env.example
```

`app.js` is kept separate from `server.js` so tests can load the full app without opening a port.

---

## Getting started (Windows PowerShell)

### 1. Install dependencies

```powershell
cd ModernInteria
npm run install:all
```

### 2. Configure the backend: `server/.env`

`server/.env` already exists with empty values. Open it in VS Code and fill in:

| Variable | What to put |
| -------- | ----------- |
| `PORT` | `5000` |
| `NODE_ENV` | `development` |
| `MONGODB_URI` | Your Atlas connection string (see below) |
| `JWT_SECRET` | A long random string (see the command below) |
| `CLIENT_URL` | `http://localhost:5173` |
| `ADMIN_EMAIL` | The owner's login email |
| `ADMIN_PASSWORD` | 12+ characters with upper-case, lower-case and a number |
| `CLOUDINARY_*` | Leave empty for now (used in a later phase) |

To generate a strong `JWT_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copy the output into `JWT_SECRET=`.

### 3. Connect MongoDB Atlas

1. In [MongoDB Atlas](https://cloud.mongodb.com), open your cluster and click **Connect**, then **Drivers**.
2. Copy the connection string. It looks like
   `mongodb+srv://<username>:<password>@<cluster-host>/?retryWrites=true&w=majority`
3. Replace `<username>` and `<password>` with your **database user** (from Atlas, under **Database Access**).
   - If the password contains special characters such as `@ : / ? # %`, URL-encode them. For example, `@` becomes `%40`.
4. Add a database name after the host, for example `.../modern-interia?retryWrites=true&w=majority`.
5. Paste the whole string into `MONGODB_URI=` in `server/.env`.
6. In Atlas, go to **Network Access** and add your current IP address. Otherwise the connection will time out.

### 4. Create the single admin account

```powershell
cd server
npm run init-admin
```

- The first run creates the admin. Later runs do nothing ("admin already exists").
- The database itself allows only one admin, enforced by a unique index.
- Once the account is created, you can delete the `ADMIN_PASSWORD` value from `.env`.
- Forgot the password? Put a new `ADMIN_PASSWORD` (with the same `ADMIN_EMAIL`) in `.env` and run:
  ```powershell
  npm run init-admin -- --reset-password
  ```
  This also **signs out every existing session** on all devices. Remove `ADMIN_PASSWORD` from `.env` again afterwards.

### 5. Configure the frontend: `client/.env`

`client/.env` already exists with the default value:

```
VITE_API_URL=http://localhost:5000/api
```

Anything that starts with `VITE_` ends up in the browser bundle, so it is public. Never put secrets in the client.

### 6. Run the app (two terminals)

```powershell
# Terminal 1 - API on http://localhost:5000
cd server
npm run dev

# Terminal 2 - website on http://localhost:5173
cd client
npm run dev
```

- Website: http://localhost:5173
- Admin login: http://localhost:5173/admin/login
- API health: http://localhost:5000/api/health

Stop either one with **Ctrl + C**. The API then shuts down gracefully.

### Other commands

```powershell
cd server; npm test        # run backend tests (no Atlas needed)
cd client; npm run build   # production build into client/dist
```

---

## Public website (Phase 2)

| Page | URL | Notes |
| ---- | --- | ----- |
| Home | `/` | Hero, introduction, services index, featured inspiration, why us, process, CTA |
| About | `/about` | Introduction, philosophy, residential & commercial focus, commitment, process |
| Services | `/services` | All 9 services. Each has an anchor such as `/services#modular-kitchens` |
| Projects | `/projects` | Category filter, shareable as `/projects?category=kitchen` |
| Gallery | `/gallery` | Category filter and keyboard-accessible lightbox |
| Contact | `/contact` | Contact details and enquiry form. `/contact?service=false-ceilings` pre-selects the service |

### Editing website content

- **Business details** (phone, email, WhatsApp number, navigation): `client/src/config/site.js`
- **Services text and images:** `client/src/data/services.js`
- **Projects:** `client/src/data/projects.js`
- **Gallery:** `client/src/data/gallery.js`
- **Process steps and "why us" points:** `client/src/data/company.js`

Images are objects such as `{ provider: 'unsplash', id, alt }` or `{ provider: 'url', url, alt }`. The `url` form is how uploaded photos (for example from Cloudinary) will plug in later. Always write a meaningful `alt` description.

### Placeholder images

All photos are **inspiration images from Unsplash**, not Modern Interia projects, and the site labels them clearly. The full list of sources and the licence are in [client/IMAGE_CREDITS.md](client/IMAGE_CREDITS.md). Replace them with real project photography as soon as it is available.

### Contact form

The enquiry API does not exist yet; it is planned for a later phase. Until then:

- The form validates every field.
- When submitted, it **does not send anything**. It clearly says online submission is coming soon.
- It offers **Send via WhatsApp** and **Send via Email** buttons, which open a message pre-filled with the visitor's details.

To connect it later, build `POST /api/enquiries` and set `enquiryApiEnabled: true` in `client/src/config/site.js`. The form will then call `submitEnquiry()` in `client/src/services/enquiryService.js`.

## Admin dashboard (Phase 3A)

Sign in at `/admin/login`. The dashboard has a sidebar on large screens (1024 px and up) and a slide-in menu on phones and tablets.

| Section | URL | Status |
| ------- | --- | ------ |
| Overview | `/admin` | **Working.** Welcome message, account details, live API/database status from the server, and placeholders for project, gallery and enquiry counts (shown as "—" until those modules exist, never invented numbers) |
| Projects, Gallery, Services, Enquiries, Testimonials, Settings | `/admin/projects` etc. | **Coming soon** pages. They explain what the module will do and where that content comes from today. They have no forms and do not pretend to save anything |

- If the session ends while you are using the dashboard (expired, logged out on another device, or password reset), the next request returns 401 and you are taken back to the login page with a notice.
- To add a module later: build its API under `server/src/routes/admin/`, set `ready: true` for it in `client/src/config/adminNav.js` and give it a real route in `client/src/routes/AppRoutes.jsx`.

## Roadmap

- **Phase 3B onward:** projects and gallery management (MongoDB models, CRUD API under `/api/admin`, Cloudinary image uploads). The public Projects and Gallery pages will load from the API instead of `src/data`. Then services, testimonials and business settings.
- **Enquiries:** API for the contact form, plus enquiry management in the dashboard.

## API

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| GET | `/api/health` | none | API and database status (`200` when ok, `503` if the DB is down) |
| POST | `/api/auth/login` | none, rate-limited | Body `{ email, password }` (validated). Sets the auth cookie |
| GET | `/api/auth/me` | admin cookie | Returns the logged-in admin |
| POST | `/api/auth/logout` | none | Revokes the current session server-side (if valid) and clears the cookie |
| GET | `/api/admin/overview` | admin cookie | Dashboard data: admin account, database name, whether Cloudinary settings are present (values never returned), module counts (`null` until built) |

All errors share one shape: `{ "success": false, "message": "...", "details"?: {...} }`. Validation errors list each field in `details`, for example `{ "email": "Enter a valid email address." }` or `{ "query.limit": "Limit must be at most 50." }`.

There is **no** registration endpoint. The only way to create the admin is the server-side script.

### Adding admin endpoints (rules for every new module)

1. Mount the routes inside `server/src/routes/admin/index.js`, e.g. `router.use('/projects', projectAdminRoutes)`. That router already applies the admin rate limiter and `requireAdmin` to everything below it. Never mount admin routes anywhere else.
2. Validate every input with `validate({ body, params, query })` from `middleware/validate.js`, using zod schemas in `src/validation/`. Use `.strict()` objects for params and query. Read parsed values from `req.body`, `req.params` and `req.validated.query`.
3. Build Mongo filters field by field from validated values. Never spread client input into a query. Use `sortSchema([...allowed])` for sorting and `paginationShape()` for paging.
4. `sanitizeFilter` is on globally. If server code truly needs an operator in a filter, wrap it in `mongoose.trusted({ ... })`.

---

## Security notes

### How login works

1. The admin submits their email and password. The server checks the password against its **bcrypt** hash (12 rounds).
2. The server signs a **JWT** (HS256, 1-day expiry, with issuer and audience checked on verify).
3. The JWT is sent back as an **HTTP-only cookie** (`mi_admin_token`, `Path=/api`). Browser JavaScript cannot read it, so an XSS bug cannot steal it. The token is never put in `localStorage` or in a response body.
4. On every protected request, `requireAdmin` verifies the JWT, checks that the admin still exists in the database, **and** checks that the token's version (`tv` claim) matches the admin's current `tokenVersion`.

**Session revocation.** `tokenVersion` is incremented on **logout** and on **password reset** (`init-admin --reset-password`). Every token issued before that stops working immediately, including a cookie that was copied or stolen. Because there is only one admin account, logging out signs out every device. Admin records created before Phase 3A have no `tokenVersion` stored; they are treated as version 0, so no migration is needed. Tokens issued before Phase 3A have no version at all and are rejected once, so the admin signs in again.

Other protections:

- **Login rate limit:** 5 failed attempts per 15 minutes per IP.
- **Public API rate limit:** 300 requests per 15 minutes per IP (health, auth and future public endpoints).
- **Admin API rate limit:** a separate 600 requests per 15 minutes per IP for `/api/admin/*`, configurable with `ADMIN_RATE_LIMIT_MAX`. It runs before authentication, so unauthenticated probing is throttled too.
- **Request validation** with zod: wrong types (for example `{ "$ne": null }` instead of a string), unknown query keys and out-of-range values are rejected with 400.
- **Mongoose `sanitizeFilter`** is enabled as a second layer against NoSQL operator injection.
- **Same error for wrong email or wrong password**, with similar response times, so attackers can't learn which emails exist.
- **Helmet** security headers.
- **Strict CORS allow-list** (only `CLIENT_URL`).
- **JSON body size limit** of 10 kb.
- **Password hashes are never returned.** The hash field is excluded by default and stripped from JSON.

### Local development cookies

`localhost:5173` and `localhost:5000` count as the **same site** (browsers ignore the port when deciding this). That means the default `SameSite=Lax` cookie works locally without `Secure`.

### Production: cross-origin cookies and CSRF

**Recommended: host the frontend and API under one domain**, for example `moderninteria.com` and `api.moderninteria.com`.

- These count as the same site, so keep `COOKIE_SAME_SITE=lax` (the default).
- Lax cookies are not sent on cross-site POST requests, which already blocks classic CSRF.
- In production the cookie is automatically `Secure` (HTTPS only).

**If the frontend and API are on different domains** (for example `myapp.vercel.app` and `myapi.onrender.com`):

- Set `COOKIE_SAME_SITE=none`. The cookie then becomes `SameSite=None; Secure`, and the browser sends it with every request to the API, including requests started from other sites. That is exactly the situation CSRF attacks exploit.
- This project already has a defence for that case. `verifyOrigin` middleware rejects any POST/PUT/PATCH/DELETE whose `Origin` header is not in `CLIENT_URL`. Strict CORS also stops other sites from reading responses, and requiring JSON bodies forces a CORS preflight for cross-site requests.
- Some browsers (Safari, and Chrome with third-party cookies blocked) may refuse cross-site cookies entirely. That is one more reason to prefer the same-domain setup.
- For extra safety on a cross-site setup, add a CSRF token (double-submit cookie pattern) in a later phase.

Production checklist:

- `NODE_ENV=production`
- `CLIENT_URL=https://your-domain`. It must be HTTPS; the server refuses to start otherwise.
- Use a new, long `JWT_SECRET`.
- `trust proxy` is turned on automatically in production, so rate limiting and secure cookies work behind Render/Railway/Nginx.

### Known limitations

- Logging out signs out **all** devices (single admin, single token version). Per-device sessions would need a session collection.
- The rate limiter keeps its counts in memory, so they reset on restart and aren't shared between multiple server instances. Use a shared store such as Redis if you scale out.
