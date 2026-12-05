# Modern Interia

**Transforming Spaces. Creating Experiences.**

Website for Modern Interia, a premium interior design and contracting business in Mumbai, Maharashtra, India. It is built on the MERN stack (MongoDB, Express, React, Node.js).

> **Status: Phase 2 complete (public website).**
> - Phase 1 delivered the foundation and secure single-admin authentication.
> - Phase 2 added the full public website: Home, About, Services, Projects, Gallery and Contact.
> - Coming later: the admin dashboard, project and image management, and the enquiry API (see the Roadmap below).

---

## Tech stack

| Layer    | Tools |
| -------- | ----- |
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios, React Hook Form, Lucide React |
| Backend  | Node.js, Express 5, MongoDB Atlas + Mongoose 9, JWT, bcrypt, Helmet, CORS, express-rate-limit, cookie-parser, morgan |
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
│   │   │   ├── common/     # Loader, ErrorFallback, ErrorBoundary, Logo, ResponsiveImage, PageHero,
│   │   │   │               # SectionHeading, CtaBanner, Reveal, FilterBar, SampleBadge, InspirationNotice, ScrollManager
│   │   │   ├── layout/     # Header, MobileMenu, Footer, WhatsAppButton
│   │   │   ├── home/       # HomeHero, HomeIntro, ServicesPreview, FeaturedProjects, WhyChooseUs, ProcessSteps
│   │   │   ├── services/   # ServiceDetail
│   │   │   ├── projects/   # ProjectCard
│   │   │   ├── gallery/    # GalleryGrid, Lightbox
│   │   │   └── contact/    # ContactForm, ContactDetails
│   │   ├── config/         # site.js: business name, phone, email, nav links, feature flags
│   │   ├── context/        # AuthContext (who is logged in)
│   │   ├── data/           # services.js, projects.js, gallery.js, company.js (website content)
│   │   ├── hooks/          # useAuth, usePageMeta, useCategoryFilter, useFocusTrap, useBodyScrollLock
│   │   ├── layouts/        # MainLayout (public), AdminLayout (admin + auth)
│   │   ├── pages/          # Home, About, Services, Projects, Gallery, Contact, NotFound, admin/*
│   │   ├── routes/         # AppRoutes, ProtectedRoute
│   │   ├── services/       # api.js (Axios), authService, healthService, enquiryService (Phase 4)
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
    │   ├── controllers/    # authController, healthController
    │   ├── middleware/     # requireAdmin, rateLimiters, verifyOrigin, notFound, errorHandler
    │   ├── models/         # Admin
    │   ├── routes/         # /api/health, /api/auth
    │   ├── scripts/        # initAdmin.js (creates the single admin)
    │   ├── services/       # authService, passwordService (bcrypt), tokenService (JWT)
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

The enquiry API does not exist yet; it is planned for Phase 4. Until then:

- The form validates every field.
- When submitted, it **does not send anything**. It clearly says online submission is coming soon.
- It offers **Send via WhatsApp** and **Send via Email** buttons, which open a message pre-filled with the visitor's details.

To connect it later, build `POST /api/enquiries` and set `enquiryApiEnabled: true` in `client/src/config/site.js`. The form will then call `submitEnquiry()` in `client/src/services/enquiryService.js`.

## Roadmap

- **Phase 3:** admin dashboard with projects and gallery management (MongoDB models, CRUD API, Cloudinary image uploads). The public Projects and Gallery pages will load from the API instead of `src/data`.
- **Phase 4:** enquiry API for the contact form, plus enquiry management in the dashboard.

## API (Phase 1)

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| GET | `/api/health` | none | API and database status (`200` when ok, `503` if the DB is down) |
| POST | `/api/auth/login` | none, rate-limited | Body `{ email, password }`. Sets the auth cookie |
| GET | `/api/auth/me` | admin cookie | Returns the logged-in admin |
| POST | `/api/auth/logout` | none | Clears the auth cookie |

All errors share one shape: `{ "success": false, "message": "...", "details"?: {...} }`.

There is **no** registration endpoint. The only way to create the admin is the server-side script.

---

## Security notes

### How login works

1. The admin submits their email and password. The server checks the password against its **bcrypt** hash (12 rounds).
2. The server signs a **JWT** (HS256, 1-day expiry, with issuer and audience checked on verify).
3. The JWT is sent back as an **HTTP-only cookie** (`mi_admin_token`, `Path=/api`). Browser JavaScript cannot read it, so an XSS bug cannot steal it. The token is never put in `localStorage` or in a response body.
4. On every protected request, `requireAdmin` verifies the JWT **and** checks that the admin still exists in the database.

Other protections:

- **Login rate limit:** 5 failed attempts per 15 minutes per IP.
- **Overall API rate limit:** 300 requests per 15 minutes per IP.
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

### Known limitations (by design for Phase 1)

- Logout clears the cookie, but the JWT is stateless. A token copied before logout stays valid until it expires (1 day). A token-version or deny-list check can be added later if needed.
- The rate limiter keeps its counts in memory, so they reset on restart and aren't shared between multiple server instances. Use a shared store such as Redis if you scale out.
