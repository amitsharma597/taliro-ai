# Taliro AI

A full-stack dark-themed AI chat application built with the MERN stack and the Google Gemini SDK (`@google/genai`). It supports real-time token streaming over Server-Sent Events (SSE), mid-stream abort with partial-reply persistence, JWT + bcrypt authentication, strict per-user conversation isolation, smart auto-generated chat titles, voice input, and response regeneration.

**Live App:** [https://taliro-ai.vercel.app](https://taliro-ai.vercel.app)  
**Backend API:** [https://taliro-ai.onrender.com](https://taliro-ai.onrender.com)  
**Repository:** [https://github.com/amitsharma597/taliro-ai](https://github.com/amitsharma597/taliro-ai)

> **Note:** The backend runs on Render's free tier, so the first request after an idle period typically takes ~30–60 seconds to wake up. You can sign up right away with any test email (no email verification required) to explore the full workspace.

---

## Features

- **Real-Time SSE Streaming:** Streams AI responses progressively over `POST /api/chat/stream` using `fetch()`, `ReadableStream`, and `TextDecoder`, with custom SSE events (`meta`, `chunk`, `done`, `title`, `error`).
- **Stop Mid-Stream & Preserve Partial Output:** Aborting an active stream with `AbortController` stops generation cleanly and keeps the partial response saved in MongoDB.
- **Smart Auto-Titles & Inline Rename:** New conversations automatically receive a concise 3–5 word title generated after the first reply; titles can be edited inline (`Enter` to save, `Escape` to cancel) or deleted.
- **Authentication & Data Isolation:** Direct email/password signup and login using `bcryptjs` password hashing and JWT (`Authorization: Bearer <token>`), automatic logout on `401` responses, and `userId`-scoped MongoDB queries on every chat operation.
- **Response Controls & Rich Markdown:** Renders GitHub-flavored Markdown (`remark-gfm`) with syntax-highlighted code blocks, copy buttons, message regeneration, text-to-speech playback, and voice-to-text input.
- **Dark Glass UI:** Responsive obsidian-and-violet interface built with `Plus Jakarta Sans`, collapsible sidebar, and dedicated login/signup view.

---

## Architecture & Engineering Highlights

- **Bearer Auth on SSE Streams:** Uses `fetch()` instead of native `EventSource` so streaming `POST` requests can pass JSON payloads and `Authorization: Bearer <token>` headers while handling `401` expirations consistently.
- **Database Indexing:** `Conversation` documents include a compound index on `{ userId: 1, updatedAt: -1 }` so sidebar lookups filter by owner and sort newest-first in a single index scan.
- **Password & Input Hardening:** `password` uses `select: false` on the `User` schema, raw password length is validated before hashing (6–72 characters to match bcrypt's 72-byte limit), message length is capped at 8,000 characters, and string type checks block object-injection payloads.
- **Tiered Rate Limiting & Security Middleware:** Configures `helmet`, strict `CLIENT_URL` CORS origin matching, `trust proxy` (`1`) behind Render, a `1mb` JSON body limit, centralized `notFoundHandler` / `errorHandler`, and separate `express-rate-limit` tiers (`apiLimiter`, `aiLimiter`, `authLimiter`).
- **Clean Session Teardown:** Keying the React `<ChatWorkspace key={user.id} />` component by user ID unmounts prior chat state and aborts in-flight streams automatically on logout or account switch.

---

## Tech Stack

| Layer          | Technologies                                                                                                                                   |
| :------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**   | React 19, Vite 8, Lucide React, React Markdown, `remark-gfm`, React Syntax Highlighter                                                         |
| **Backend**    | Node.js, Express 5, `@google/genai` (default `gemini-3.8-flash`), `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `dotenv` |
| **Database**   | MongoDB Atlas, Mongoose                                                                                                                        |
| **Deployment** | Vercel (Frontend), Render (Backend)                                                                                                            |

---

## Project Structure

```text
taliro-ai/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuthPage.jsx
│   │   │   ├── ChatWindow.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── Sidebar.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── useAuth.js
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
└── server/
    ├── config/
    │   ├── db.js
    │   └── gemini.js
    ├── controllers/
    │   ├── authController.js
    │   └── chatController.js
    ├── middleware/
    │   ├── authMiddleware.js
    │   ├── errorHandler.js
    │   └── rateLimiter.js
    ├── models/
    │   ├── Conversation.js
    │   └── User.js
    ├── routes/
    │   ├── authRoutes.js
    │   └── chatRoutes.js
    ├── server.js
    └── package.json
```

---

## API Overview

| Method   | Endpoint               | Auth / Limiter                                 | Description                                        |
| :------- | :--------------------- | :--------------------------------------------- | :------------------------------------------------- |
| `GET`    | `/`                    | Public                                         | Health check (`Welcome to Taliro AI API`)          |
| `POST`   | `/api/auth/signup`     | Public · `authLimiter` (15 / 15m)              | Register user, hash password, return JWT           |
| `POST`   | `/api/auth/login`      | Public · `authLimiter` (15 / 15m)              | Authenticate user and return JWT                   |
| `GET`    | `/api/auth/me`         | Bearer · `apiLimiter` (100 / 15m)              | Verify token and return current user               |
| `POST`   | `/api/chat/stream`     | Bearer · `apiLimiter` + `aiLimiter` (20 / 15m) | Stream AI reply over SSE and generate smart titles |
| `POST`   | `/api/chat/regenerate` | Bearer · `apiLimiter`                          | Regenerate a specific assistant message            |
| `GET`    | `/api/chat`            | Bearer · `apiLimiter`                          | List the signed-in user's conversations            |
| `GET`    | `/api/chat/:id`        | Bearer · `apiLimiter`                          | Fetch a single owned conversation                  |
| `PATCH`  | `/api/chat/:id`        | Bearer · `apiLimiter`                          | Rename an owned conversation (max 60 chars)        |
| `DELETE` | `/api/chat/:id`        | Bearer · `apiLimiter`                          | Delete an owned conversation                       |

---

## Local Setup

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB Atlas cluster or local MongoDB instance
- Google Gemini API key

### 1. Clone the repository

```bash
git clone [https://github.com/amitsharma597/taliro-ai.git](https://github.com/amitsharma597/taliro-ai.git)
cd taliro-ai
```

### 2. Configure and start the backend (`server/`)

```bash
cd server
npm install
```

Create `server/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash
JWT_SECRET=your_random_64_byte_hex_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Generate a strong `JWT_SECRET` using Node:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Start the backend:

```bash
npm start
```

### 3. Start the frontend (`client/`)

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

By default, `client/src/services/api.js` falls back to `http://localhost:5000`. To point the local frontend at a different backend URL, create `client/.env` and set `VITE_API_URL` (no trailing slash).

---

## Deployment

- **Backend (Render):** Set Root Directory to `server`, Build Command to `npm install`, Start Command to `npm start`, and configure your MongoDB URI, Gemini API key, `GEMINI_MODEL`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, and `CLIENT_URL=https://taliro-ai.vercel.app` (no trailing slash). Render injects `PORT` automatically.
- **Frontend (Vercel):** Set Root Directory to `client`, Framework Preset to `Vite`, Build Command to `npm run build`, Output Directory to `dist`, and add `VITE_API_URL=https://taliro-ai.onrender.com` (as a public Config variable, no trailing slash).

---

## Author

**Amit Sharma** — [GitHub](https://github.com/amitsharma597)
