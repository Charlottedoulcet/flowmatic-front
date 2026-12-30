<h1 align="center">✈️ Flowmatic — Frontend</h1>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/MUI-v7-007FFF?style=for-the-badge&logo=mui&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/React_Hook_Form-7-EC5990?style=for-the-badge&logo=reacthookform&logoColor=white" />
  <img src="https://img.shields.io/badge/Axios-1.x-5A29E4?style=for-the-badge&logo=axios&logoColor=white" />
</p>

<p align="center">
  🎬 <a href="https://youtu.be/2Y1YIsrA-W8"><strong>Watch the demo video</strong></a>
</p>

---

## 📖 About the Project

**Flowmatic** is a B2B web application that lets travel agencies create, manage and send professional, branded travel quotes. Employees can upload a PDF itinerary, let AI extract the data, review it in a dynamic form, and generate a polished quote preview — all in one flow.

The project was developed as a final bootcamp project following a professional workflow with **React**, **MUI (Material UI)**, **React Hook Form**, and **JWT authentication with role-based access control**.

The app communicates with a Spring Boot backend ([flowmatic-back](https://github.com/Charlottedoulcet/flowmatic-back)) that manages authentication, quotes, employees and agency settings. Architecture, API and business rules are in [ARCHI.md](https://github.com/Charlottedoulcet/flowmatic-back/blob/dev/ARCHI.md).

### 🎯 Project Goals

- Build a complete SPA with React 19 and React Router 7
- Consume a REST API with Axios and centralized JWT interceptors
- Implement JWT authentication with persistent auth context
- Manage role-based UI (ADMIN vs EMPLOYEE) with protected routes
- Build a dynamic multi-section quote form with React Hook Form
- Integrate Claude AI PDF extraction into the creation flow
- Apply a consistent design system using MUI with a custom theme

---

## ✨ Main Features

- 🔐 **JWT Authentication** — login, register, persistent session via localStorage
- 👥 **Role-based access** — ADMIN manages employees and agency settings, EMPLOYEE works on quotes
- 📊 **Dashboard** — stats and revenue per currency, search, status filter, pagination, "mine" or whole agency
- 🔄 **Status changes** — with a history timeline
- 📝 **Quote creation** — form with PDF upload + AI extraction prefill
- ✏️ **Quote editor** — edit all quote sections (days, inclusions, payments, supplements, accommodations) while the quote is pending or sent
- 👀 **Quote preview** — branded, client-ready quote page using agency colors and logo
- 📄 **PDF export** — "Télécharger PDF" button with full `@media print` styling for a clean export
- 🤖 **PDF-to-quote AI flow** — upload a PDF, Claude extracts the data, user validates before saving
- 🖼️ **Cover image picker** — search Unsplash via backend or upload a custom image to Cloudinary
- 🏢 **Agency settings** — logo upload, brand colors (color pickers), terms & conditions (ADMIN only)
- 👤 **Employee management** — create, edit, delete employees (ADMIN only)
- 🔗 **Public share link** — a client opens a read-only quote without an account
- 💾 **Unsaved changes warning** on the quote forms and terms and conditions
- 🛡️ **Protected routes** — public / authenticated / role-gated pages

---

## 🛠️ Technologies

| Technology               | Use                                          |
| ------------------------ | -------------------------------------------- |
| React 19                 | UI library, functional components and hooks  |
| React Router DOM 7       | SPA routing with public and protected routes |
| MUI v7                   | Component library with custom theme          |
| React Hook Form 7        | Form state management and validation         |
| react-colorful           | Color picker for agency brand colors         |
| Axios                    | HTTP client with JWT interceptors            |
| Vite 8                   | Dev server and production bundler            |
| Vitest + Testing Library | Unit and component tests                     |
| ESLint                   | Code quality and consistency                 |

---

## 📁 Project Structure

```
src/
├── pages/        # one per route
├── components/   # by feature: dashboard, employees, layout, quote, settings, shared
├── routes/       # router and route guards
├── context/      # auth state
├── services/     # Axios instance and API calls
├── hooks/  utils/  styles/
└── test/         # Vitest setup and MSW server
```

---

## 🐳 Run everything with Docker (recommended)

The Compose stack (Postgres + back + front) lives in the separate **`flowmatic-infra`** repository (private), next to this repo:

```bash
cd ../flowmatic-infra && cp .env.example .env && docker compose up --build
```

The app is then served at `http://localhost:5173`. `VITE_API_URL` is baked in at build time (build arg). The manual setup below still works.

---

## 🚀 Installation & Setup

### Prerequisites

- **Node.js 22** (a recent 22.x: the test environment needs 22.22.2 or later)
- **npm**
- The **Backend** running at `http://localhost:8080` ([setup](https://github.com/Charlottedoulcet/flowmatic-back#readme))

### Steps

1. **Clone the repository**

```bash
git clone https://github.com/Charlottedoulcet/flowmatic-front.git
cd flowmatic-front
```

2. **Install dependencies**

```bash
npm install
```

3. **Configure environment variables**

```env
# .env
VITE_API_URL=http://localhost:8080/api
```

4. **Start the development server**

```bash
npm run dev
```

App available at `http://localhost:5173`.

---

## 📜 Available Scripts

| Command           | Description                      |
| ----------------- | -------------------------------- |
| `npm run dev`     | Start dev server with hot reload |
| `npm run build`   | Compile for production           |
| `npm run preview` | Preview the production build     |
| `npm test`        | Run the tests (Vitest)           |
| `npm run lint`    | Check code quality with ESLint   |

---

## 🗺️ Application Routes

| Route                 | Page                | Access        |
| --------------------- | ------------------- | ------------- |
| `/`                   | Redirects to the dashboard or employees | 🔒 Auth |
| `/login`              | Login               | 🌐 Public     |
| `/register`           | Register            | 🌐 Public     |
| `/dashboard`          | Dashboard           | 🔒 EMPLOYEE (admin-only accounts go to `/employees`) |
| `/quotes/new`         | Create Quote        | 🔒 EMPLOYEE   |
| `/quotes/:id/edit`    | Edit Quote          | 🔒 EMPLOYEE   |
| `/quotes/:id/preview` | Quote Preview + PDF | 🔒 Auth       |
| `/settings`           | Agency Settings     | 👑 ADMIN only |
| `/employees`          | Employees           | 👑 ADMIN only |
| `/p/:token`           | Shared quote        | 🌐 Public     |

---

## 🔗 Connection with the Backend

<details>
<summary><strong>Axios setup & services</strong></summary>

The frontend communicates with the REST API via **Axios**. The base URL is configured via `VITE_API_URL`.

JWT tokens are automatically injected into every request via an Axios **request interceptor** in `api.js`. On a `401` response, the interceptor logs the user out and redirects to `/login`. A tab never sends another account's token.

| Service              | Description                                        |
| -------------------- | -------------------------------------------------- |
| `authService.js`     | Register new agency, login                         |
| `quoteService.js`    | Full quote CRUD + PDF extraction endpoint          |
| `userService.js`     | Create, list, update, delete employees             |
| `agencyService.js`   | Get and update agency settings (logo, colors, T&C) |
| `uploadService.js`   | Upload images to Cloudinary via backend            |
| `unsplashService.js` | Search cover images via Unsplash                   |
| `shareService.js`    | Create, read and revoke public share links         |
| `publicQuoteService.js` | Read a shared quote without authentication      |

</details>

---

## 🔐 Authentication & Authorization

Auth state is managed with a **React Context** (`AuthContext`):

- On login, the JWT token and user info (`id`, `agencyId`, names, `roles`) are stored in `localStorage` and the context.
- `ProtectedRoute` redirects unauthenticated users to `/login`.
- `RoleRoute` restricts access to ADMIN-only pages (Settings, Employees).
- The `Navbar` adapts its menu items based on the user's role.

---

## 🤖 AI PDF Extraction Flow

1. User opens the **Create Quote** page
2. User drops a PDF into the **PdfUploadZone** component
3. Frontend calls `POST /api/quotes/extract` (multipart)
4. Backend sends the PDF to the **Claude API** (Sonnet 4.6) and returns structured JSON
5. The extracted data prefills the quote form via React Hook Form's `reset()`
6. User reviews, adjusts, and saves the quote

---

## 📄 PDF Export

The **QuotePreviewPage** includes a **"Télécharger PDF"** button (in `PreviewTopBar`) that triggers `window.print()`. All preview components include `@media print` CSS rules to hide navigation, adjust layout and page breaks — producing a clean, agency-branded PDF directly from the browser.

---

## ⚙️ CI

GitHub Actions (`.github/workflows/ci.yml`) runs on push and pull requests to `dev` and `main`:

- **test**: Node 22, `npm ci`, `npm run lint`, `npx vitest run`, `npm run build`.
- **docker**: `docker build .` (no push).

Run the same locally:

```bash
npm ci && npm run lint && npx vitest run && npm run build
docker build .
```

## 👩‍💻 Team

| Developer                   | GitHub                                                   | LinkedIn                                                        |
| --------------------------- | -------------------------------------------------------- | --------------------------------------------------------------- |
| **Marie-Charlotte Doulcet** | [@Charlottedoulcet](https://github.com/Charlottedoulcet) | [LinkedIn](https://www.linkedin.com/in/marie-charlottedoulcet/) |

> 💙 Project developed during the **FemCoders Bootcamp P8 — March 2026**

---

## 🌱 Possible Future Improvements

- 👥 **Customer book** per agency
- 📧 **Send quote by email**
- ✅ **Online acceptance** of a shared quote
- 🌍 **Internationalization (i18n)** — French / English
- 🌗 **Dark / light theme**
- 🗂️ **Drag-and-drop day reordering**
