# Modern Interia

**Transforming Spaces. Creating Experiences.**

Website for Modern Interia, a premium interior design and contracting business in Mumbai, Maharashtra, India. It is built on the MERN stack (MongoDB, Express, React, Node.js).

> **Status: Phase 3G complete (website settings and content management).**
> - Phase 1 delivered the foundation and secure single-admin authentication.
> - Phase 2 added the full public website: Home, About, Services, Projects, Gallery and Contact.
> - Phase 3A added server-side session revocation, a protected `/api/admin` router, request validation and the admin dashboard shell with a real Overview page.
> - Phase 3B added projects management: a Project model, public and admin APIs, server-side Cloudinary uploads, admin list and form pages, and public Projects, project detail and homepage featured sections driven by the API.
> - Phase 3C added gallery management: a GalleryItem model, public and admin APIs, uploads to their own Cloudinary folder, admin list and form pages, and a public Gallery page driven by the API.
> - Phase 3D added enquiry management: the contact form now saves enquiries through a protected public API, and admins can search, filter, track, annotate and follow up on them, with enquiry statistics on the Overview.
> - Phase 3E added testimonials management: a Testimonial model, public and admin APIs, admin list and form pages, a homepage testimonials section that shows published testimonials only, and testimonial counts on the Overview.
> - Phase 3F added services management: a Service model, public and admin APIs, optional service photos in their own Cloudinary folder, admin list and form pages, and a Services page, homepage section and footer driven by the API (published services only), plus service counts on the Overview.
> - Phase 3G added website settings: business details, homepage hero, About introduction, social links, business hours, footer, SEO defaults, logo and favicon are edited in the dashboard and used across the website.
> - All planned dashboard modules are now built (see the Roadmap below).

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
│   │   │   ├── services/   # ServiceDetail, ServiceImage (photo or plain panel)
│   │   │   ├── contact/    # ContactForm, ContactDetails, BusinessHours
│   │   │   ├── projects/   # ProjectCard
│   │   │   ├── gallery/    # GalleryGrid, Lightbox
│   │   │   └── contact/    # ContactForm, ContactDetails
│   │   ├── config/         # site.js (navigation), defaultSettings.js + settings.js (website settings defaults and rules), adminNav.js
│   │   ├── context/        # AuthContext (who is logged in, signs out on 401)
│   │   ├── data/           # projects.js, gallery.js (labelled samples), company.js (website content)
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
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | From your Cloudinary dashboard. Needed for project photo uploads; without them, uploads return a clear 503 error and everything else still works |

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
cd server; npm run seed-services             # add the nine initial services as drafts (see "Services management")
cd server; npm run seed-services -- --publish  # same, but published
cd server; npm run init-settings             # create the website settings from the current content (see "Website settings")
cd client; npm run build   # production build into client/dist
```

If `npm test` fails to find the tests on your Node.js version (seen on Node 22, because of how the script passes the `tests/` folder), run the same tests with:

```powershell
cd server; node --test --test-concurrency=1 "tests/*.test.js"
```

---

## Public website (Phase 2)

| Page | URL | Notes |
| ---- | --- | ----- |
| Home | `/` | Hero (text, buttons and optional photo from Settings > Homepage), introduction, services index (published services from the API: featured ones if any are featured, otherwise all; hidden when none are published), featured projects (from the API), why us, client testimonials (published only, from the API; hidden when there are none), process, CTA |
| About | `/about` | Introduction, philosophy, residential & commercial focus, commitment, process |
| Services | `/services` | Published services from the API, in display order. Each has an anchor such as `/services#modular-kitchens`. With nothing published it says the service details are being updated and links to Contact. The footer lists the same published services |
| Projects | `/projects` | Published projects from the API, category filter (shareable as `/projects?category=kitchen`), "Load more" |
| Project detail | `/projects/:slug` | Description, category, location and a photo lightbox. Drafts and unknown slugs show "Project not found" |
| Gallery | `/gallery` | Published gallery images from the API, category filter (`/gallery?category=kitchen`), "Load more" and a keyboard-accessible lightbox |
| Contact | `/contact` | Contact details and business hours (from Settings) and the enquiry form. `/contact?service=false-ceilings` pre-selects the service |

### Editing website content

- **Business details, homepage hero, About introduction, hours, social links, footer, SEO, logo and favicon:** the admin dashboard (`/admin/settings`); see "Website settings" below. Navigation links: `client/src/config/site.js`
- **Services:** managed in the admin dashboard (`/admin/services`); see "Services management" below
- **Projects:** managed in the admin dashboard (`/admin/projects`). `client/src/data/projects.js` holds only the labelled inspiration samples shown while nothing is published
- **Gallery:** managed in the admin dashboard (`/admin/gallery`). `client/src/data/gallery.js` holds only the labelled inspiration samples shown while nothing is published
- **Process steps and "why us" points:** `client/src/data/company.js`

Images are objects such as `{ provider: 'unsplash', id, alt }` or `{ provider: 'url', url, alt }`. The `url` form is how uploaded photos (for example from Cloudinary) will plug in later. Always write a meaningful `alt` description.

### Placeholder images

Until projects are published, the Projects page and the homepage featured section show **sample layouts labelled as inspiration**. As soon as one project is published, both switch to real projects only, and real project photos never carry an inspiration label. If the featured API fails or no project is featured, the homepage falls back to the labelled samples.

The Gallery page works the same way: labelled inspiration samples until the first gallery image is published, then real images only. Samples and real images are never mixed. If the gallery API fails, the page shows an error with a retry button rather than falling back to stock photos.

All stock photos are **inspiration images from Unsplash**, not Modern Interia projects, and the site labels them clearly. The full list of sources and the licence are in [client/IMAGE_CREDITS.md](client/IMAGE_CREDITS.md). Replace them with real project photography as soon as it is available.

### Contact form

The form saves enquiries through `POST /api/enquiries` (see "Enquiry management" below).

- Fields: full name, phone number, email (optional), service required, project location, and message / project requirements. Required fields are marked, and every field is validated inline before anything is sent.
- The success message appears **only after the server has saved the enquiry**. While it is saving, the button shows "Sending…" and further submits are ignored.
- If sending fails (no connection, server or database problem, too many submissions), the form says clearly that the enquiry was **not** sent, keeps everything typed, and offers **Send via WhatsApp** and **Send via Email** with the details pre-filled.
- Server-side field errors are shown next to the matching field.
- Calling, WhatsApp and email remain available on the page as alternative contact methods.

## Admin dashboard (Phase 3A)

Sign in at `/admin/login`. The dashboard has a sidebar on large screens (1024 px and up) and a slide-in menu on phones and tablets.

| Section | URL | Status |
| ------- | --- | ------ |
| Overview | `/admin` | **Working.** Welcome message, account details, live API/database status, real project, gallery, testimonial and service counts (total, published, drafts; each count opens the filtered list), and enquiry statistics (see "Enquiry management") |
| Projects | `/admin/projects` | **Working.** See "Projects management" below |
| Gallery | `/admin/gallery` | **Working.** See "Gallery management" below |
| Enquiries | `/admin/enquiries` | **Working.** See "Enquiry management" below |
| Testimonials | `/admin/testimonials` | **Working.** See "Testimonials management" below |
| Services | `/admin/services` | **Working.** See "Services management" below |
| Settings | `/admin/settings` | **Working.** See "Website settings" below |

- If the session ends while you are using the dashboard (expired, logged out on another device, or password reset), the next request returns 401 and you are taken back to the login page with a notice.
- To add a module later: build its API under `server/src/routes/admin/`, set `ready: true` for it in `client/src/config/adminNav.js` and give it a real route in `client/src/routes/AppRoutes.jsx`.

## Projects management (Phase 3B)

**List (`/admin/projects`):** thumbnail, title, URL, category, status, featured star and last update. Search (title, short description, location), category and status filters, and pagination, all kept in the URL. Row actions: publish/unpublish, feature/unfeature, edit, delete (with a confirmation that names the project and how many images will be removed).

**Form (`/admin/projects/new`, `/admin/projects/:id/edit`):**

- Title, URL slug (optional, generated from the title; it does **not** change when the title is edited later), short description, full description (blank line = new paragraph), category, location.
- Status (Draft = hidden, Published = live), featured toggle, display order (lower first).
- Cover image (required to publish) and up to 20 additional images, with previews, alt text, reorder, replace and remove. JPEG, PNG or WebP up to 5 MB each; at most 10 new images per save.
- Nothing is uploaded until you press Save. Leaving with unsaved changes asks for confirmation.

**Categories:** residential, commercial, kitchen, furniture, windows, renovation. They are defined in `server/src/constants/projectCategories.js` and `client/src/config/projectCategories.js`; a test fails if the two lists differ.

### Cloudinary image handling

- All uploads go **through the API** (`multer` memory storage → Cloudinary `upload_stream`). The browser never talks to Cloudinary directly and never sees credentials or upload signatures.
- Files are checked three times: by the browser, by MIME type, and by their **real content** (magic bytes) on the server. Cloudinary is also restricted to jpg/png/webp. Large images are scaled down to at most 2560 px.
- Folder: `modern-interia/projects`. The database stores `secureUrl`, `publicId`, `width`, `height` and `alt`. Public responses expose only `url`, `alt`, `width`, `height`.
- Public pages request resized, auto-format images (`f_auto,q_auto`, width/height) through `cloudinaryImage()` in `client/src/utils/images.js`.
- **Order of operations on save:** validate → upload new files (if any upload fails, the others from that request are deleted and nothing is saved) → save to MongoDB (with a version check; a conflicting edit returns 409) → **only then** delete replaced or removed images. Deleting a project removes the record first, then its images.
- Old images are deleted only if they are inside `modern-interia/projects/` **and** no other project still references them. A failed Cloudinary delete never undoes the save; the response includes a warning and the admin sees it.
- A request can only reference images already attached to **that** project, by `publicId`. The client never sends image URLs, so it cannot attach or delete another project's image.

## Gallery management (Phase 3C)

**List (`/admin/gallery`):** thumbnail, title, location (or alt text), category, status and last update. Search (title, location), category and status filters, and pagination, all kept in the URL. Row actions: publish/unpublish, edit, delete (with confirmation).

**Form (`/admin/gallery/new`, `/admin/gallery/:id/edit`):**

- Title, description (shown in the full-screen viewer), category, location, display order, Draft/Published.
- One image per item (required), with preview, replace, upload progress and alt text. Alt text is **required to publish**; drafts may be saved without it.
- Nothing is uploaded until you press Save. Leaving with unsaved changes asks for confirmation.

**Categories:** living, bedroom, kitchen, bathroom, workspace, commercial (shown as Living Spaces, Bedrooms, Kitchens, Bathrooms, Workspaces, Commercial). These are the categories the Gallery page already used. They are defined in `server/src/constants/galleryCategories.js` and `client/src/config/galleryCategories.js`; a test fails if the two lists differ.

**Images:** gallery uploads use the same server-side pipeline as projects (memory-only upload, MIME + real-content checks, JPEG/PNG/WebP, 5 MB, scaled to at most 2560 px) but go to their own folder, `modern-interia/gallery`. On save: validate → upload → save (409 on a conflicting edit; the new upload is removed) → only then delete the replaced image. Gallery operations only ever delete ids under `modern-interia/gallery/` that no other gallery item uses; project operations only ever delete ids under `modern-interia/projects/`. Neither module can delete the other's images. The shared upload/delete helpers are in `server/src/services/imageUploads.js`.

## Enquiry management (Phase 3D)

**Stored data (`Enquiry` model):** customer name, phone (normalised, e.g. `+919876543210`), email (optional, lower-case), service, project location, message, status, internal admin notes, source (`website`), first-contacted time, and created/updated times. Nothing else is stored: no IP address, browser details, passwords, payment details or documents.

**Services:** the nine services on the website plus "Other". Values are the service slugs (`home-interiors`, `modular-kitchens`, ...), defined in `server/src/constants/enquiry.js` and `client/src/config/enquiry.js`; a test fails if they differ from each other or from the initial services in `server/src/data/initialServices.js`. This list is fixed: services added later in the dashboard are not added to the contact form automatically, so visitors choose "Other" for them.

**Statuses:** `new` → `contacted` → `in_progress` → `converted`, or `closed`. Any status can be changed to any other (for example reopening a closed enquiry). The first move to contacted / in progress / converted records the first-contact time.

**Public endpoint protection (`POST /api/enquiries`):**

- Strict validation; unknown fields are rejected, so visitors cannot set `status`, `adminNotes` or anything internal. Text is trimmed and HTML/control characters are removed. Messages with more than two links are rejected as spam.
- Rate limit: 5 **accepted** enquiries per hour per IP (`ENQUIRY_RATE_LIMIT_MAX`), on top of the general API limit. Rejected submissions don't count, so a visitor fixing a typo isn't locked out.
- Bodies over 10 KB are rejected. Browser submissions from other websites are rejected by the Origin check.
- Honeypot: a hidden `website` field. If it is filled in, the response looks like a normal success but nothing is saved.
- Duplicates: an identical enquiry (same phone, service and message) within 10 minutes is not saved again; the visitor still sees the success message.
- Database failures return a safe 503 message. Database errors and stack traces are never sent to visitors.
- No enquiry data can be read through any public endpoint.

**List (`/admin/enquiries`):** customer, phone, email, service, location, status and date, newest first. Search (name, email, phone in any format), status, service and date-range filters, pagination, and a Refresh button. Filters are kept in the URL. Row actions: view, call, WhatsApp.

**Detail (`/admin/enquiries/:id`):** all customer details and the full message.

- Status buttons for the current stage: Mark as contacted, Move to in progress, Mark as converted, Close enquiry, Reopen.
- Internal notes (admin-only, up to 2000 characters). If the enquiry was changed in another tab, saving is refused with a "Reload" option instead of overwriting.
- Follow up: **Open WhatsApp chat** opens `wa.me/<customer number>` with a suggested greeting. Nothing is sent automatically, and notes are never included. Call and email links are also provided.
- Delete (with confirmation) only for **new** or **closed** enquiries. Active and converted enquiries must be closed first; the server enforces this too.

**Overview:** totals per status (each tile opens the filtered list), the five most recent enquiries, and a 14-day enquiries-per-day bar chart (India time). All of this comes from one database aggregation.

The API never sends emails, SMS or WhatsApp messages.

## Testimonials management (Phase 3E)

**Stored data (`Testimonial` model):** customer name, designation (optional), review, rating (whole number 1–5), project type (optional, free text), location (optional), status (`draft` / `published`), featured, display order, a permission confirmation, the first-published time, and created/updated times. There are no customer photos.

**Genuine reviews only:** testimonials are created only by the admin; there is no public way to submit one. New testimonials are drafts unless **Published** is chosen. Publishing is refused, by the server as well as the form, unless the admin ticks *"This is a genuine review from a real client, and they agreed to it being shown on the website"* (`permissionConfirmed`). Unticking it on a published testimonial is refused too: move it to drafts first.

**Validation:** strict schemas (unknown fields such as `publishedAt` are rejected). HTML tags and control characters are removed, then the review must still be 10–1000 characters, so empty or markup-only reviews are rejected. Limits are defined in `server/src/constants/testimonials.js` and `client/src/config/testimonials.js`; a test fails if they differ.

**List (`/admin/testimonials`):** client, designation, review excerpt, rating, status, featured star and last update. Search (name, review, location, project type), status, rating and featured filters, pagination and a Refresh button, all kept in the URL. Row actions: publish/unpublish, feature/unfeature, view and edit, delete (with confirmation). Testimonials without the permission confirmation are flagged.

**Form (`/admin/testimonials/new`, `/admin/testimonials/:id/edit`):** all fields, a 1–5 star picker, the permission confirmation, status, featured and display order, with a live preview of the card exactly as visitors will see it. Leaving with unsaved changes asks for confirmation (Cancel button and closing the tab). The Save button is disabled while saving, so a double-click cannot create two testimonials.

**Homepage:** a "What our clients say" section between "Why Modern Interia" and the process section, showing up to six published testimonials. Order: featured first, then display order (lower first), then most recently published. The first featured testimonial is shown as a large quote, other featured ones get a gold border, and the rest are listed too. If nothing is published, or the API cannot be reached, the section is not shown at all; there are no sample reviews.

**Overview:** a Testimonials card with total, published and draft counts; the counts open the filtered list.

## Services management (Phase 3F)

**Stored data (`Service` model):** title, slug (used in `/services#<slug>`), short description, full description, category (optional free text such as Residential), scope-of-work items (up to 12), an optional cover image (Cloudinary URL, public id, size and alt text), status (`draft` / `published`), featured, display order, the first-published time, and created/updated times. Limits are in `server/src/constants/services.js` and `client/src/config/services.js`; a test fails if they differ.

**Images:** optional. Uploads use the same server-side pipeline as projects and gallery (memory-only, MIME + real-content checks, JPEG/PNG/WebP, 5 MB) into the `modern-interia/services` folder. When an image is replaced or removed, the old one is deleted **after** the save succeeds, and only if it is in the services folder and no other service uses it. Until a photo is uploaded, the nine initial services show the same default (Unsplash) photos the site used before, listed in `client/src/data/serviceImages.js` and `client/IMAGE_CREDITS.md`; an uploaded photo always replaces the default. Services added later have no default and show a plain styled panel with their name until a photo is uploaded.

**List (`/admin/services`):** thumbnail, title, featured star, anchor link and category, short description, display order, status and last update. Search (title and descriptions), status and featured filters, pagination and a Refresh button, all kept in the URL. Row actions: publish/unpublish, feature/unfeature, edit, delete (with confirmation).

**Form (`/admin/services/new`, `/admin/services/:id/edit`):** all fields, scope items one per line (blank lines and duplicates are dropped), status, featured, display order and the cover image with alt text. The slug is generated from the title when left empty on creation; a slug already in use is reported next to the field. If the service is changed by another request while a save is in progress (for example during an image upload), the save is refused with `409` and the new upload is removed. A form left open in another tab is **not** detected: the last save wins. Leaving with unsaved changes asks for confirmation, and the Save button is disabled while saving.

**Website:** the Services page, the homepage "What we do" section and the footer show **published services only**, ordered by display order and then title. The homepage lists featured services if any are featured, otherwise all published services.

**Initial services (seed):** the nine services from the previous static website (Home, Office and Commercial Interiors, Custom Furniture, Sliding Windows, Aluminium Windows, Modular Kitchens, False Ceilings, Civil & Renovation Work) are in `server/src/data/initialServices.js`, with the same text as before and no photos.

```powershell
cd server
npm run seed-services               # adds them as drafts (review, then publish in the dashboard)
npm run seed-services -- --publish  # adds them already published
```

The script uses `MONGODB_URI` from `server/.env`. It only **adds** services whose slug does not exist yet; existing services, including ones edited in the dashboard, are never changed, so it is safe to run more than once. Note that a seeded service you deleted will be added again if you re-run it.

> **Important after deploying Phase 3F:** service content now comes from the database. Until services are seeded **and published**, the live Services page shows "Our service details are being updated", the homepage services section is hidden and the footer shows a single "Our services" link. Until you upload real photos in the dashboard, the nine initial services keep their previous default photos.

**Overview:** a Services card with total, published and draft counts; the counts open the filtered list.

## Website settings (Phase 3G)

**One settings document.** All settings live in a single MongoDB document (`WebsiteSettings`, key `"site"`). The key has a unique index and cannot be changed, so a second settings document can never be created, even by two requests at the same time.

**Sections and where they appear:**

| Settings tab | Fields | Used on the website |
| --- | --- | --- |
| General | Business name, tagline, short description | Logo wordmark, page titles, footer tagline, About page introduction and description, WhatsApp/email greetings |
| Homepage | Hero heading and subheading, description, primary and optional secondary button (text + link), optional hero photo with alt text | Homepage hero. Without a photo, the stock photo is shown with its “Inspiration image” label |
| About | Small heading, heading, description (paragraphs), optional experience line, optional photo with alt text | “Who we are” section of the About page |
| Contact & social | Business email, primary phone, WhatsApp number, alternate phone, street address, city, state, country, postal code; Instagram, Facebook, LinkedIn, YouTube and Pinterest links | Header, mobile menu, footer, Contact page, every call/email/WhatsApp button; social links in the footer (empty ones hidden) |
| Business hours | Per day: open or closed, opening and closing time, optional note; plus “Show business hours on the website” | Contact page, only when shown is ticked |
| Footer | Footer description, copyright text, closing banner heading and description | Footer; the “Let’s discuss your space” banner on several pages |
| SEO | Default page title, default description, optional sharing (Open Graph) image | Homepage title and description, pages without their own description, link previews |
| Branding | Logo, favicon | Header, footer and admin sidebar logo (otherwise the name wordmark); browser tab icon |

**Initial settings.** Every field defaults to the content the website showed before Phase 3G (in `server/src/data/defaultSettings.js`, mirrored in `client/src/config/defaultSettings.js`; a test fails if they differ). Details the website never stated are left empty: street address, postal code, alternate phone, social links, business hours (hidden) and experience text. Nothing is invented. The settings document is created the first time the admin opens Settings, or with:

```powershell
cd server
npm run init-settings
```

Running it again leaves existing settings exactly as they are. Until the document exists, the public API returns the built-in defaults (it never writes).

**Saving.** Each card on the Settings page saves only its own fields with `PATCH /api/admin/settings/<section>`. On the server this is one atomic update of that section's fields, so saving one section can never reset another. All input is validated with strict schemas (unknown fields are rejected); text has HTML tags and control characters removed; button links must be pages of this website (`/contact`) or full `http(s)://` links; social links must be `https://` links on the platform's own domain; phone numbers must be valid Indian or international numbers; each open day needs an opening time before its closing time (overnight hours are not supported).

**Images** (hero, About, sharing image, logo, favicon) use the shared upload pipeline (memory-only, real-content check, JPEG/PNG/WebP, 5 MB; favicon 1 MB) into `modern-interia/settings`. The size is read from the file before uploading: hero at least 1200 × 600 px, About 600 × 600, sharing image 600 × 315, logo 80 × 32, favicon square and at least 32 × 32. Replacing or removing a saved image asks for confirmation; the old image is deleted only after the save succeeds, only if it is in the settings folder, and only if no other settings field still uses it. If the image was changed elsewhere in the meantime, the save is refused (`409`) and the new upload is removed.

**Website data layer.** The website loads `GET /api/settings` once per visit and shares it with every page. While it loads, or if it fails, the built-in defaults are shown, so contact links always work. The Settings page refreshes it after each save, so the admin sees changes straight away; other visitors see them on their next visit or page reload.

## Roadmap

- All planned admin modules (projects, gallery, enquiries, testimonials, services and settings) are built.

## API

| Method | Path | Auth | Description |
| ------ | ---- | ---- | ----------- |
| GET | `/` | none | Short service description pointing to `/api/health` (the API has no web page) |
| GET | `/api/health` | none | API and database status (`200` when ok, `503` if the DB is down) |
| POST | `/api/auth/login` | none, rate-limited | Body `{ email, password }` (validated). Sets the auth cookie |
| GET | `/api/auth/me` | admin cookie | Returns the logged-in admin |
| POST | `/api/auth/logout` | none | Revokes the current session server-side (if valid) and clears the cookie |
| GET | `/api/admin/overview` | admin cookie | Dashboard data: admin account, database name, whether Cloudinary settings are present (values never returned), module counts (projects: total/published/drafts; others `null` until built) |
| GET | `/api/projects` | none | Published projects only. Query: `page`, `limit` (≤24), `category`, `search`, `featured`, `sort` (`displayOrder`, `publishedAt`, `title`, prefix `-` for descending) |
| GET | `/api/projects/featured` | none | Published + featured projects. Query: `limit` (≤12, default 4) |
| GET | `/api/projects/:slug` | none | One published project, or 404 (drafts are never returned) |
| GET | `/api/admin/projects` | admin cookie | All projects. Query: `page`, `limit` (≤50), `search`, `category`, `status`, `featured`, `sort` (`updatedAt`, `createdAt`, `title`, `displayOrder`) |
| GET | `/api/admin/projects/:id` | admin cookie | One project (any status) |
| POST | `/api/admin/projects` | admin cookie | Create. JSON, or `multipart/form-data` with a `data` field (JSON) plus `coverImage` (1 file) and `images` (≤10 files) |
| PATCH | `/api/admin/projects/:id` | admin cookie | Partial update, same formats. `coverImage`/`images` describe the full new image list (see `server/src/validation/projectSchemas.js`) |
| PATCH | `/api/admin/projects/:id/status` | admin cookie | Body `{ status: "draft" \| "published" }`. Publishing requires a cover image |
| PATCH | `/api/admin/projects/:id/featured` | admin cookie | Body `{ featured: true \| false }` |
| DELETE | `/api/admin/projects/:id` | admin cookie | Deletes the project, then its images |
| GET | `/api/gallery` | none | Published gallery images only. Query: `page`, `limit` (≤48, default 12), `category`, `sort` (`displayOrder`, `publishedAt`, `title`) |
| GET | `/api/admin/gallery` | admin cookie | All gallery items. Query: `page`, `limit` (≤50), `search`, `category`, `status`, `sort` (`updatedAt`, `createdAt`, `title`, `displayOrder`) |
| GET | `/api/admin/gallery/:id` | admin cookie | One gallery item (any status) |
| POST | `/api/admin/gallery` | admin cookie | Create. `multipart/form-data` with a `data` field (JSON: title, description, category, location, alt, displayOrder, status) and one `image` file (required) |
| PATCH (or PUT) | `/api/admin/gallery/:id` | admin cookie | Partial update, JSON or multipart. Sending an `image` file replaces the image. PUT is an alias with the same partial behaviour |
| PATCH | `/api/admin/gallery/:id/status` | admin cookie | Body `{ status: "draft" \| "published" }`. Publishing requires alt text |
| PATCH | `/api/admin/gallery/:id/order` | admin cookie | Body `{ displayOrder: 0-9999 }` |
| DELETE | `/api/admin/gallery/:id` | admin cookie | Deletes the item, then its image |
| POST | `/api/enquiries` | none, rate-limited | Body `{ customerName, phone, email?, service, location, message }` (strict). Returns `201` with a confirmation message once saved (`200` for a duplicate resubmission). Never returns the stored record |
| GET | `/api/admin/enquiries` | admin cookie | Query: `page`, `limit` (≤50, default 20), `search` (name, email, phone), `status`, `service`, `from`/`to` (ISO date-times, inclusive), `sort` (`createdAt` default newest first, `updatedAt`, `customerName`). Rows omit the message and notes |
| GET | `/api/admin/enquiries/:id` | admin cookie | Full enquiry, including message, notes and `version` |
| PATCH | `/api/admin/enquiries/:id/status` | admin cookie | Body `{ status, version? }`. A stale `version` returns `409` |
| PATCH | `/api/admin/enquiries/:id/notes` | admin cookie | Body `{ adminNotes, version }` (`version` required; `409` if the enquiry changed since it was loaded) |
| DELETE | `/api/admin/enquiries/:id` | admin cookie | Only for `new` or `closed` enquiries; otherwise `409` |
| GET | `/api/testimonials` | none | Published testimonials only. Query: `page`, `limit` (≤24, default 6), `featured` (`true`/`false`). Featured first, then display order, then newest. Returns only `id, customerName, designation, review, rating, projectType, location, featured` |
| GET | `/api/admin/testimonials` | admin cookie | Query: `page`, `limit` (≤50, default 12), `search` (name, review, location, project type), `status`, `rating` (1–5), `featured`, `sort` (`updatedAt` default newest first, `createdAt`, `customerName`, `rating`, `displayOrder`) |
| GET | `/api/admin/testimonials/:id` | admin cookie | One testimonial with all fields |
| POST | `/api/admin/testimonials` | admin cookie | Body `{ customerName, review, rating, designation?, projectType?, location?, status?, featured?, displayOrder?, permissionConfirmed? }` (strict). Defaults: draft, not featured, order 0. Publishing needs `permissionConfirmed: true` |
| PATCH | `/api/admin/testimonials/:id` | admin cookie | Any of the fields above; omitted fields stay unchanged. An empty body is rejected |
| PATCH | `/api/admin/testimonials/:id/status` | admin cookie | Body `{ status }`. Publishing without the permission confirmation returns `400` |
| PATCH | `/api/admin/testimonials/:id/featured` | admin cookie | Body `{ featured }` |
| PATCH | `/api/admin/testimonials/:id/order` | admin cookie | Body `{ displayOrder }` (0–9999) |
| DELETE | `/api/admin/testimonials/:id` | admin cookie | Deletes the testimonial; `404` if it does not exist |
| GET | `/api/services` | none | Published services only (at most 100), ordered by display order then title. Query: `featured` (`true`/`false`) |
| GET | `/api/admin/services` | admin cookie | Query: `page`, `limit` (≤50, default 12), `search` (title, short and full description), `status`, `featured`, `sort` (`displayOrder`, `title`, `updatedAt`, `createdAt`) |
| GET | `/api/admin/services/:id` | admin cookie | One service with all fields |
| POST | `/api/admin/services` | admin cookie | Create. JSON, or `multipart/form-data` with a `data` field (JSON: title, slug?, shortDescription, description?, category?, features?, coverImageAlt?, status?, featured?, displayOrder?) plus an optional `image` file. Duplicate slug returns `409` |
| PATCH | `/api/admin/services/:id` | admin cookie | Partial update, same formats. An `image` file replaces the cover image; `removeCoverImage: true` removes it (not both). An empty update is rejected |
| PATCH | `/api/admin/services/:id/status` | admin cookie | Body `{ status: "draft" \| "published" }` |
| PATCH | `/api/admin/services/:id/featured` | admin cookie | Body `{ featured: true \| false }` |
| PATCH | `/api/admin/services/:id/order` | admin cookie | Body `{ displayOrder }` (0–9999) |
| DELETE | `/api/admin/services/:id` | admin cookie | Deletes the service, then its image |
| GET | `/api/settings` | none | Public website settings (read-only; never creates anything). No ids, timestamps or Cloudinary public ids; images as `{ url, alt, width, height }`; business hours only when shown on the website |
| GET | `/api/admin/settings` | admin cookie | All settings with image metadata. Creates them from the current website content if they do not exist yet |
| PATCH | `/api/admin/settings/:section` | admin cookie | `business`, `homepage`, `about`, `social`, `business-hours`, `footer`, `seo` or `branding`. JSON, or `multipart/form-data` with a `data` field (JSON) plus the section's image files (`heroImage`, `aboutImage`, `ogImage`, `logo`, `favicon`). Only the fields sent change. Image flags: `removeHeroImage`, `removeAboutImage`, `removeOgImage`, `removeLogo`, `removeFavicon`; alt text: `heroImageAlt`, `aboutImageAlt`. An empty update is rejected |

Admin write responses are `{ success, message, data: { project | item | enquiry | testimonial | service | settings }, warnings? }`. `warnings` lists image clean-up problems that did not stop the save.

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
- **No caching of auth and admin responses.** Everything under `/api/auth` and `/api/admin` is sent with `Cache-Control: no-store`, including error responses (401, 403, 404, 429), so browsers, CDNs and proxies never store session-dependent or private data such as enquiries. Public endpoints (`/api/settings`, `/api/services`, `/api/health`, ...) are unchanged.

### Local development cookies

`localhost:5173` and `localhost:5000` count as the **same site** (browsers ignore the port when deciding this). That means the default `SameSite=Lax` cookie works locally without `Secure`.

### Production: same-origin `/api` on Vercel

The frontend and API are separate Vercel projects on different `*.vercel.app` addresses, which browsers treat as different sites. To make the admin cookie a first-party cookie (so Safari, iPhone and private windows accept it), the frontend can call the API through its own address:

- `client/vercel.json` rewrites `/api/*` to `https://modern-interia-api.vercel.app/api/*`. This rule must stay **before** the `/(.*)` → `/index.html` catch-all.
- With `VITE_API_URL=/api`, every frontend request goes to the same-origin `/api` path, and Vercel forwards it to the production API.
- Deploying the rewrite changes nothing for visitors on its own: the site keeps calling the API directly until `VITE_API_URL` is changed.
- Change the frontend's **Production** `VITE_API_URL` to `/api` separately, **only after** the rewrite is deployed and tested (`/api/health` on the frontend address returns the API's JSON, and admin login works through it). Vite builds the value into the site, so redeploy the frontend after changing it.
- Only after that, switch the API's `COOKIE_SAME_SITE` to `lax`. Keep `CLIENT_URL` unchanged: browsers still send an `Origin` header on same-origin writes.
- To roll back, set `COOKIE_SAME_SITE=none` on the API **first**, then restore `VITE_API_URL=https://modern-interia-api.vercel.app/api` (or roll back the frontend deployment).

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
- If the server crashes after uploading new images but before saving the project, those images stay in Cloudinary unused (nothing deletes them automatically). Look in the `modern-interia/projects` folder for images not used by any project if this ever happens.
- Image deletion failures (for example Cloudinary unavailable) leave the old image in Cloudinary; the save still succeeds and the admin sees a warning.
- Both points above apply to gallery, service and settings images too (folders `modern-interia/gallery`, `modern-interia/services` and `modern-interia/settings`).
- Page titles, descriptions, the sharing image and the favicon are set by the browser after the page loads. Search engines that run JavaScript (such as Google) see them; link previews on WhatsApp and social media read the static `client/index.html`, which still holds the original title, description and favicon.
- The contact form's service list is fixed (see "Enquiry management"); the WhatsApp and email greetings use the business name from the settings.
- The rate limiter keeps its counts in memory, so they reset on restart and aren't shared between multiple server instances. Use a shared store such as Redis if you scale out. This matters most for the enquiry form limit on serverless hosting (e.g. Vercel), where each instance keeps its own count.
- Enquiry spam protection is basic (honeypot, rate limit, link limit, duplicate check, Origin check). Scripts that call the API directly without an Origin header are only limited by the rate limit. A CAPTCHA was deliberately not added.
