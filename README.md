# 🚀 LeadFlow AI

> End-to-end AI-powered CRM CSV import platform built with React, Node.js/Express, PostgreSQL (Neon + Prisma 8), JWT authentication, and Google Gemini.

<div align="center">

![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?style=flat-square&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19.x-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=flat-square&logo=vite&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-AI-4285F4?style=flat-square&logo=google&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

</div>

---

## 🌐 Live Demo

<div align="center">

| | Link | Platform |
|--|------|----------|
| 🎨 **Frontend** | [leadflow-ai-sooty.vercel.app](https://leadflow-ai-sooty.vercel.app/) | [![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://leadflow-ai-sooty.vercel.app/) |
| ⚙️ **Backend API** | [leadflow-ai-t3d7.onrender.com](https://leadflow-ai-t3d7.onrender.com/) | [![Render](https://img.shields.io/badge/Deployed%20on-Render-46E3B7?style=flat-square&logo=render&logoColor=black)](https://leadflow-ai-t3d7.onrender.com/) |

> **Note:** The Render backend runs on a free tier — the first request may take **~30 seconds** to wake up. Use the **Try 1-Click Demo Account** + **Try Sample Messy CSV** buttons to test the full workflow in seconds.

</div>

---

## 📖 Overview

Sales teams export CSVs with inconsistent column names (`"First Name"`, `"Last Name"`, `"Email Address"`, `"Org"`, `"Remarks"`). **LeadFlow AI** streamlines CSV-to-CRM onboarding with:

1. **AI Header Mapping + Human Review:** Google Gemini maps CSV headers to a 10-field CRM schema, Zod validates the output, and each column is classified (`Matched`, `Needs Review`, or `Unmapped`). Users can override any mapping in the UI and re-run transformation.
2. **Data Quality & Duplicate Detection:** Rows are checked for valid email format, phone digit length, required contact info (`fullName` or `email`), and in-file email/phone duplicates. Clean records are separated from failed/duplicate rows.
3. **Full Persistence & Ownership:** Users, imports, column mappings, clean records, and row errors are persisted in **Neon PostgreSQL** with **JWT authentication** and strict per-user ownership checks.

---

## 🖼️ Screenshots

### Upload & Preview

![LeadFlow AI — Upload Screen](./docs/screenshots/screenshot-upload.png)

### AI Mapping & CRM Results

![LeadFlow AI — Results Screen](./docs/screenshots/screenshot-results.png)

---

## ✨ Current Capabilities

- ✅ **JWT Authentication & 1-Click Demo:** Register, sign in, or launch a demo session with strict ownership checks on all import routes
- ✅ **CSV Upload & Sample File:** Drag-and-drop `.csv` upload (up to 5 MB, UTF-8 BOM stripping) + 1-click **Try Sample Messy CSV**
- ✅ **AI Header Mapping + Manual Overrides:** Gemini maps headers (`gemini-flash-latest` with timeout & fallback), validated with Zod, editable via dropdowns (`PATCH /imports/:id/mapping`)
- ✅ **Multi-Column Merge:** Combines multiple columns mapped to the same target (e.g., `First Name` + `Last Name` → `fullName`)
- ✅ **Row Validation & Deduplication:** Flags `INVALID_EMAIL`, `INVALID_PHONE`, `MISSING_CONTACT`, `DUPLICATE_EMAIL`, and `DUPLICATE_PHONE`
- ✅ **Clean & Error Exports:** Download cleaned records as **CSV** or **JSON**, and download failed/duplicate rows as an **Error Report CSV**
- ✅ **Import History & Server-Side Pagination:** Browse past imports, search records via PostgreSQL (`ILIKE`), and paginate server-side
- ✅ **Security:** `helmet` security headers, `CORS_ORIGIN` allowlist, and rate limiting on API and import routes
- ✅ **Unit Tests:** Node built-in test runner (`node --test`) covering CSV parsing, Zod mapping validation, row transformation, and data quality checks

---

## 🏛️ Architecture

```
                        User Browser
                             │
                    ┌────────▼────────┐
                    │   React + Vite  │
                    │   Frontend UI   │
                    └────────┬────────┘
                             │  HTTP + JWT (Axios)
                    ┌────────▼────────────────────────┐
                    │       Express.js Backend        │
                    │   Helmet · CORS · Rate Limit    │
                    │             /api/v1             │
                    └──────┬──────────┬──────────┬────┘
                           │          │          │
              ┌────────────▼──┐  ┌────▼─────┐  ┌─▼────────────────────┐
              │  Auth Routes  │  │ /preview │  │ /import & /imports   │
              │ (JWT + bcrypt)│  │ (Multer  │  │ (Gemini AI + Zod +   │
              └────────────┬──┘  │  + Papa) │  │  Quality & Dedupe)   │
                           │     └────┬─────┘  └─┬────────────────────┘
                           │          │          │
                    ┌──────▼──────────▼──────────▼────┐
                    │     Neon PostgreSQL (Prisma 8)  │
                    │  users · imports · mappings ·   │
                    │  import_records · import_errors │
                    └─────────────────────────────────┘
```

---

## 🗂️ Project Structure

```
leadflow-ai/
├── backend/
│   ├── src/
│   │   ├── config/          # Postgres pool (db.js) & Prisma 8 client (prisma.js)
│   │   ├── constants/       # Standard CRM field allowlist (crmFields.js)
│   │   ├── controllers/     # auth, preview, import, imports controllers
│   │   ├── middlewares/     # auth, upload, rateLimit, error middlewares
│   │   ├── prisma/          # contract.prisma, contract.json, contract.d.ts
│   │   ├── prompts/         # Gemini header mapping prompt builder
│   │   ├── routes/          # auth, preview, import routes
│   │   ├── services/        # ai/gemini, csv/parseCsv, csv/importCsv, transform, quality
│   │   ├── storage/         # PostgreSQL import persistence & ownership queries
│   │   ├── validators/      # Zod mapping schema & status classifier
│   │   ├── app.js
│   │   └── server.js
│   └── tests/               # Node built-in unit tests (parseCsv, mapping, transform, quality)
│
└── frontend/
    └── src/
        ├── api/             # Axios instance with JWT interceptor
        ├── components/      # AuthPanel, UploadForm, PreviewTable, ImportButton,
        │                    # MappingTable, ErrorReportTable, ResultTable, ImportHistory
        ├── App.jsx
        └── index.css
```

---

## 🗄️ Database Schema (PostgreSQL / Prisma 8)

Defined in [`backend/src/prisma/contract.prisma`](backend/src/prisma/contract.prisma):

- **`users`**: `id`, `email` (unique), `name`, `passwordHash`, `isDemo`, `createdAt`, `updatedAt`
- **`imports`**: `id`, `userId` (FK), `filename`, `status`, `headers` (JSON), `rawRows` (JSON), `totalRows`, `cleanCount`, `errorCount`, `duplicateCount`, `createdAt`, `updatedAt`
- **`import_mappings`**: `id`, `importId` (FK), `sourceHeader`, `targetField`, `status`, `isUserEdited`
- **`import_records`**: `id`, `importId` (FK), `rowIndex`, `fullName`, `email`, `phone`, `company`, `city`, `state`, `country`, `leadStatus`, `source`, `notes`, `isDuplicate`, `createdAt`
- **`import_errors`**: `id`, `importId` (FK), `rowIndex`, `field`, `errorCode`, `message`, `rawRow` (JSON)

---

## 📡 API Reference

All import routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Health check + PostgreSQL connectivity check |
| `POST` | `/api/v1/auth/register` | Register a new user |
| `POST` | `/api/v1/auth/login` | Sign in with email & password |
| `POST` | `/api/v1/auth/demo` | Sign in with the demo account |
| `GET` | `/api/v1/auth/me` | Get current authenticated user |
| `POST` | `/api/v1/preview` | Upload `.csv` (`multipart/form-data`, max 5 MB), parse & save preview |
| `POST` | `/api/v1/import` | Run Gemini mapping, transform rows, validate & persist results |
| `GET` | `/api/v1/imports` | List authenticated user's import history |
| `GET` | `/api/v1/imports/:id` | Get import metadata & column mappings |
| `PATCH` | `/api/v1/imports/:id/mapping` | Save manual mapping overrides & re-transform |
| `GET` | `/api/v1/imports/:id/records` | Server-side search (`?search=`) & pagination (`?page=&limit=`) |
| `GET` | `/api/v1/imports/:id/export` | Download cleaned records (`?format=csv` or `?format=json`) |
| `GET` | `/api/v1/imports/:id/errors` | Get per-row validation & duplicate errors |
| `GET` | `/api/v1/imports/:id/errors/export` | Download Error Report CSV |

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 22
- PostgreSQL database (e.g., [Neon](https://neon.tech))
- A [Google Gemini API key](https://ai.google.dev)

### 1. Clone the repository

```bash
git clone https://github.com/nithin-code-web/leadflow-ai.git
cd leadflow-ai
```

### 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `backend/.env`:

```env
PORT=5000
NODE_ENV=development
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-flash-latest
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
JWT_SECRET=your_64_char_random_hex_secret
```

Push the Prisma 8 schema to PostgreSQL and start the backend:

```bash
npx prisma db init
npm run dev     # Development (nodemon)
npm start       # Production
```

Run backend unit tests:

```bash
npm test
```

### 3. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

*(Optional)* Create `frontend/.env` with `VITE_API_URL=http://localhost:5000/api/v1` (defaults to `http://localhost:5000/api/v1`).

---

## 👨‍💻 Author

**Nithin Budime** — Full-Stack Developer (Node.js, React, PostgreSQL, AI Integration)

[![GitHub](https://img.shields.io/badge/GitHub-nithin--code--web-181717?style=flat-square&logo=github)](https://github.com/nithin-code-web)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-nithin--budime-0A66C2?style=flat-square&logo=linkedin)](https://linkedin.com/in/nithin-budime)

---

<div align="center">
  <sub>Built with Node.js, Express, React, PostgreSQL (Neon + Prisma), and Google Gemini AI</sub>
</div>
