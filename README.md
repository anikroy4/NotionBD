<div align="center">

# NotionBD

### A Faster, Calmer, Modern Task Workspace Built with the MERN Stack

[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.6-764ABC?style=flat-square&logo=redux&logoColor=white)](https://redux-toolkit.js.org/)
[![React Router](https://img.shields.io/badge/React_Router-v7-CA4245?style=flat-square&logo=reactrouter&logoColor=white)](https://reactrouter.com/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-111827?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Nodemailer](https://img.shields.io/badge/Nodemailer-SMTP_%2B_Ethereal-4F46E5?style=flat-square)](https://nodemailer.com/)

<p>
  <strong>Keyboard-first personal productivity</strong> split cleanly into <code>frontend/</code> and <code>backend/</code>.<br />
  Designed for instant capture, visual weekly planning, built-in focus sprints, and effortless daily flow.
</p>

[Why NotionBD](#why-notionbd) ·
[Architecture](#architecture) ·
[Quick Start](#quick-start) ·
[Shortcuts & Syntax](#keyboard-shortcuts--smart-syntax) ·
[Environment](#environment-variables) ·
[API Reference](#rest-api-reference) ·
[Design System](#design-system--accessibility) ·
[Deployment](#production-build--deployment)

</div>

---

## Why NotionBD?

Most general-purpose workspace tools require too many clicks for everyday task management. **NotionBD** keeps the clarity of structured spaces and multiple views while eliminating friction at every step:

| Workflow | Traditional Notion Setup | NotionBD |
| :--- | :--- | :--- |
| **Capture a rich task** | Open database → New row → Click Date, Priority, Tags individually | Press `N` → type `Ship hero section @today !high #ui ~30m` → live parsed chips → `Enter` |
| **Check off subtasks** | Open task page or manage nested relation tables | Expand & check subtasks **inline right inside the List view** |
| **Plan your week** | Heavy monthly calendar grid with slow property editing | **7-Day Week Planner** with drag-and-drop rescheduling + daily timebox totals |
| **Stay focused** | Requires external Pomodoro embeds or separate apps | **Built-in Focus Timer** docked in topbar that logs focused minutes straight to MongoDB |
| **Handle overdue tasks** | Manually open and reschedule each missed item one by one | **1-click Overdue Rescue** banner moves all overdue items to Today atomically |
| **Bulk edits** | Slow multi-cell editing across database views | Floating **Multi-Select Bulk Dock** (Complete, Reschedule, Reprioritize, Move, Trash) |
| **Accidental deletes** | Dig into Trash manually | **1-click Undo** directly inside live notification toasts |
| **Local dev setup** | Breaks without an external DB & SMTP server | Auto-starts **disk-persistent WiredTiger MongoDB** + **Ethereal email previews** |

---

## Key Features

### Productivity & Views
- **My Day Command Center:** Greeting header, interactive metric filter cards (`Total Today`, `In Progress`, `Overdue`, `Completed`), daily SVG progress ring, and 1-click Overdue Rescue.
- **4 Synchronized Layouts (`1`–`4`):**
  1. **List View** — Collapsible status groups, color-coded priority accent bars, inline expandable subtasks, hover quick actions (Focus, Duplicate, Remind, Star, Trash), and multi-select checkboxes.
  2. **Kanban Board** — Smooth native drag-and-drop across `To Do`, `In Progress`, and `Done` columns with subtask progress bars and optimistic Redux updates.
  3. **7-Day Week Planner** — Drag tasks onto any day (or back to Unscheduled Backlog) with live daily estimated-time summaries.
  4. **Database Table** — Semantic HTML table with sticky headers, click-to-cycle status/priority pills, focus/estimate tracking, and container-responsive stacked mobile cards.
- **Tactile Task Inspector:** Slide-over side panel with embedded Focus Timer card, 1-click segmented Status/Priority pills, quick schedule chips (`Today`, `Tomorrow`, `+1 Week`), time estimate selector, checklist progress bar, and debounced auto-saving notes.
- **Command Palette (`Ctrl+K` / `⌘K`):** Fuzzy search tasks & spaces, switch views, trigger daily email digest, or create parsed tasks directly from the palette.
- **Custom Spaces & Trash:** Create spaces with custom emojis, accent dots, optional subtle cover washes, and default layouts; soft-delete tasks to Trash with Restore, permanent delete, or Empty Trash confirmation.

### Backend, Auth & Email
- **Secure Authentication:** JWT authentication (httpOnly cookies + `Authorization: Bearer` header), `bcryptjs` password hashing, email verification, and token-based password reset.
- **Nodemailer Email Suite:** Minimal responsive HTML emails for Welcome Verification, Password Reset, Single-Task Reminders, and Daily Focus Digests. Uses your `.env` SMTP credentials in production and automatically creates live **Ethereal preview URLs** in development.
- **Hardened Express API:** Helmet security headers, strict CORS, rate limiting (`express-rate-limit`), Zod input validation, centralized error handling, and graceful shutdown.
- **Zero-Config Persistent Database:** Connects to `MONGO_URI` first (MongoDB Atlas or local `mongod`); if unavailable in development, automatically starts a local disk-backed WiredTiger MongoDB in `backend/.local-mongodb` so all data persists across restarts.

---

## Architecture

### System Overview

```mermaid
flowchart LR
  subgraph Client["Frontend (Vite + React 19)"]
    UI["Views & Inspector\nTailwind CSS v4"]
    Store["Redux Toolkit Store\nOptimistic State + Timer"]
    Router["React Router v7"]
    Axios["Axios API Client"]
    UI <--> Store
    Router --> UI
    Store --> Axios
  end

  subgraph Server["Backend (Node.js + Express)"]
    MW["Helmet · CORS · Rate Limit\nJWT Auth · Zod Validation"]
    API["REST Controllers\nAuth · Spaces · Tasks · Bulk · Focus"]
    Mail["Nodemailer Service\nHTML Templates"]
    MW --> API
    API --> Mail
  end

  subgraph Storage["Data & Email Providers"]
    DB[("MongoDB / Atlas\nor Local Persistent WiredTiger")]
    SMTP["SMTP Server\nor Ethereal Dev Inbox"]
  end

  Axios -->|"HTTP / JSON + Cookie"| MW
  API <-->|"Mongoose ODM"| DB
  Mail --> SMTP
```

### Data Model

```mermaid
erDiagram
  USER ||--o{ PAGE : owns
  USER ||--o{ TASK : owns
  PAGE ||--o{ TASK : organizes
  TASK ||--o{ SUBTASK : embeds

  USER {
    ObjectId _id
    string name
    string email
    string passwordHash
    string avatarColor
    boolean isVerified
    boolean emailRemindersEnabled
    object preferences
  }

  PAGE {
    ObjectId _id
    ObjectId user
    string title
    string icon
    string accentColor
    string cover
    string defaultView
    boolean isFavorite
    number order
  }

  TASK {
    ObjectId _id
    ObjectId user
    ObjectId page
    string title
    string status
    string priority
    date dueDate
    number estimateMinutes
    number timeSpentMinutes
    array tags
    boolean isFavorite
    boolean isTrashed
    date reminderSentAt
  }

  SUBTASK {
    ObjectId _id
    string title
    boolean completed
  }
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), Redux Toolkit 2.6, React Router DOM v7, Axios, Lucide React |
| **Backend** | Node.js (ESM), Express 4.21, Mongoose 8, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `cookie-parser`, `express-rate-limit`, Morgan |
| **Database** | MongoDB Atlas / Local MongoDB + `mongodb-memory-server` (WiredTiger persistent dev fallback) |
| **Email & Config** | Nodemailer 6 (SMTP + automatic Ethereal test accounts) & `dotenv` |

---

## Quick Start

### Prerequisites
- **Node.js** `v18+` (recommended `v20+` or `v24+`) and **npm** `v9+`
- *(Optional)* A MongoDB Atlas URI or local MongoDB instance — not required to start developing thanks to automatic local persistent MongoDB.

### 1. Clone & Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Run Both Servers

Open two terminals from the repository root (`NotionBD/`):

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm --prefix backend run dev
```

```bash
# Terminal 2 — Frontend App (http://localhost:5173)
npm --prefix frontend run dev
```

### 3. Open the App

Visit **http://localhost:5173** and either:
- Click **Try Demo Workspace (1-Click)** to jump straight into a pre-seeded workspace (`demo@notionbd.app` / `password123`), **or**
- Click **Create your free workspace** to register a new account (starter spaces and tasks are seeded automatically).

> **Persistence Note:** On startup in development, if `MONGO_URI` is unreachable, the backend stores a real WiredTiger MongoDB database in `backend/.local-mongodb/` (gitignored). Your accounts, tasks, notes, and focus logs survive server restarts automatically.

---

## Keyboard Shortcuts & Smart Syntax

### Global Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` / `⌘ + K` | Open Command Palette (search, jump, switch layouts, or create a task) |
| `N` | Focus the Smart Quick-Capture Bar |
| `1` / `2` / `3` / `4` | Switch layout: **List**, **Board**, **Week Planner**, **Table** |
| `B` | Collapse or expand the left sidebar |
| `?` | Open the Shortcuts & Smart Syntax cheatsheet modal |
| `Esc` | Close active modal/inspector or clear bulk selection |

### Natural-Language Quick-Capture Tokens

Type any combination inside the Smart Quick-Capture Bar or Command Palette:

| Token Pattern | Example | Parsed Property |
| :--- | :--- | :--- |
| `@today`, `@tomorrow`, `@nextweek`, `@mon`–`@sun`, `@YYYY-MM-DD` | `@today`, `@fri` | Schedules `dueDate` |
| `!urgent`, `!high`, `!medium`, `!low` (or `!u`/`!h`/`!m`/`!l`, `p1`–`p4`) | `!high`, `p1` | Sets `priority` |
| `#tag` | `#design #sprint` | Adds up to 6 `tags` |
| `~<n>m`, `~<n>h` | `~25m`, `~1.5h` | Sets `estimateMinutes` |

**Example input:**
```text
Finalize Q4 roadmap deck @tomorrow !high #product #strategy ~45m
```
**Creates:** Title `"Finalize Q4 roadmap deck"` · Due Tomorrow · Priority High · Tags `product`, `strategy` · Estimate `45m`.

---

## Environment Variables

### Backend — `backend/.env`

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | `development` or `production` |
| `PORT` | `5000` | Port for the Express API server |
| `CLIENT_URL` | `http://localhost:5173` | Comma-separated allowed frontend origin(s) for CORS & email links |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/notionbd` | MongoDB Atlas or local MongoDB connection URI |
| `USE_MEMORY_DB` | `true` | Falls back to local persistent WiredTiger MongoDB in dev when `MONGO_URI` is unreachable |
| `JWT_SECRET` | *(dev string)* | Signing secret for JWT tokens (**replace with a 32+ byte secret in production**) |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration window |
| `SMTP_HOST` | `smtp.gmail.com` | Nodemailer SMTP hostname |
| `SMTP_PORT` | `587` | `587` (STARTTLS) or `465` (SSL/TLS) |
| `SMTP_SECURE` | `false` | Set `true` only when using port `465` |
| `SMTP_USER` | *(empty)* | SMTP username — leave blank in dev to auto-use Ethereal preview URLs |
| `SMTP_PASS` | *(empty)* | SMTP password or provider App Password |
| `SMTP_FROM` | `"NotionBD Workspace <no-reply@notionbd.app>"` | Sender identity for transactional emails |

### Frontend — `frontend/.env`

Copy [`frontend/.env.example`](frontend/.env.example) to `frontend/.env`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:5000/api` | Backend REST API base URL |
| `VITE_APP_NAME` | `NotionBD` | Display name for the workspace |

<details>
<summary><strong>Setting up Gmail SMTP with Nodemailer (Optional)</strong></summary>

1. Enable **2-Step Verification** on your Google Account.
2. Create an **App Password** under Google Account → Security → App passwords.
3. Update `backend/.env`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=you@gmail.com
   SMTP_PASS=xxxx-xxxx-xxxx-xxxx
   SMTP_FROM="NotionBD Workspace <you@gmail.com>"
   ```
4. Restart the backend server and click **Send digest now** in Workspace Settings to test live email delivery.

</details>

---

## REST API Reference

Base URL: `http://localhost:5000/api`

### Health & Diagnostics
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/health` | No | Returns API status, active DB mode (`atlas`, `mongodb`, `local-persistent`, `memory-dev`), and mail transport mode |

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/auth/register` | No | Register user, seed starter spaces/tasks, send verification email |
| `POST` | `/auth/login` | No | Sign in and receive JWT (httpOnly cookie + response token) |
| `POST` | `/auth/logout` | No | Clear auth cookie |
| `GET` | `/auth/me` | Yes | Return authenticated user profile |
| `PATCH` | `/auth/profile` | Yes | Update name, email reminder toggle, and default view/theme preferences |
| `POST` | `/auth/verify-email` | No | Verify email using token |
| `POST` | `/auth/resend-verification` | Yes | Resend verification email via Nodemailer |
| `POST` | `/auth/forgot-password` | No | Email password reset link via Nodemailer (30-minute expiry) |
| `POST` | `/auth/reset-password` | No | Update password with reset token |

### Spaces / Pages (`/api/pages`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/pages` | Yes | List user spaces with aggregated `taskCount`, `doneCount`, and `openCount` |
| `POST` | `/pages` | Yes | Create space (`title`, `icon`, `accentColor`, `cover`, `description`, `defaultView`) |
| `PATCH` | `/pages/:id` | Yes | Update space metadata, accent color, cover, favorite pin, or default view |
| `DELETE` | `/pages/:id` | Yes | Delete space and move its tasks safely into Trash |

### Tasks, Bulk Actions, Focus & Emails (`/api/tasks`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/tasks` | Yes | List tasks with filters (`view`, `page`, `status`, `priority`, `tag`, `search`, `includeTrashed`) |
| `POST` | `/tasks` | Yes | Create task (`title`, `page`, `status`, `priority`, `dueDate`, `estimateMinutes`, `tags`, `subtasks`) |
| `GET` | `/tasks/:id` | Yes | Get single task by ID |
| `PATCH` | `/tasks/:id` | Yes | Update task properties, notes, tags, due date, estimate, or space |
| `PATCH` | `/tasks/reorder` | Yes | Batch update task ordering and Kanban column status |
| `PATCH` | `/tasks/bulk` | Yes | Atomically update `status`, `priority`, `dueDate`, `page`, or `isTrashed` for multiple task IDs |
| `POST` | `/tasks/:id/duplicate` | Yes | Clone task (with subtasks reset to unchecked) |
| `POST` | `/tasks/:id/focus-session` | Yes | Log focused minutes (`{ minutes, markDone }`) to a task |
| `POST` | `/tasks/:id/subtasks` | Yes | Append checklist subtask |
| `PATCH` | `/tasks/:id/subtasks/:subId` | Yes | Toggle completion or edit subtask title |
| `DELETE` | `/tasks/:id/subtasks/:subId` | Yes | Remove subtask |
| `POST` | `/tasks/:id/remind` | Yes | Send formatted task reminder email via Nodemailer |
| `POST` | `/tasks/digest` | Yes | Send Daily Focus Digest email (overdue, today, upcoming counts) |
| `PATCH` | `/tasks/:id/trash` | Yes | Soft-delete task to Trash |
| `PATCH` | `/tasks/:id/restore` | Yes | Restore task from Trash |
| `DELETE` | `/tasks/:id` | Yes | Permanently delete a task |
| `DELETE` | `/tasks/trash/empty` | Yes | Permanently empty all trashed tasks |

<details>
<summary><strong>Sample API Requests (curl)</strong></summary>

```bash
# 1. Sign in with the demo account
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@notionbd.app","password":"password123"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).token)")

# 2. Create a timeboxed task
curl -X POST http://localhost:5000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Review sprint metrics","priority":"high","estimateMinutes":30,"tags":["work","metrics"]}'

# 3. Trigger a Nodemailer Daily Digest email
curl -X POST http://localhost:5000/api/tasks/digest \
  -H "Authorization: Bearer $TOKEN"
```

</details>

---

## Project Structure

<details>
<summary><strong>Expand full directory tree (backend/ &amp; frontend/)</strong></summary>

```text
NotionBD/
├── README.md
├── backend/
│   ├── .env                         # Local environment config (gitignored)
│   ├── .env.example                 # Example environment template
│   ├── .gitignore
│   ├── package.json
│   └── src/
│       ├── app.js                   # Express app, security headers, CORS, rate limiting, routes
│       ├── server.js                # Entry point, DB connect, dev demo seed, signal shutdown
│       ├── config/
│       │   ├── db.js                # MongoDB / Atlas + local persistent WiredTiger fallback
│       │   └── env.js               # dotenv loader & typed config object
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── pageController.js
│       │   └── taskController.js
│       ├── middleware/
│       │   ├── auth.js              # Cookie + Bearer JWT authentication middleware
│       │   └── errorHandler.js      # Zod, Mongoose CastError, duplicate key, and 404 handlers
│       ├── models/
│       │   ├── Page.js
│       │   ├── Task.js
│       │   └── User.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── pageRoutes.js
│       │   └── taskRoutes.js
│       ├── services/
│       │   ├── mailer.js            # Nodemailer transporter + clean HTML email templates
│       │   └── seedWorkspace.js     # Starter workspace & dev demo user seeder
│       └── utils/
│           └── token.js             # JWT sign/verify & httpOnly cookie helpers
│
└── frontend/
    ├── .env                         # Frontend Vite env config
    ├── .env.example
    ├── .gitignore
    ├── index.html                   # FOUC-free color-scheme bootstrap & Google Fonts
    ├── package.json
    ├── vite.config.js               # Vite + React + @tailwindcss/vite + API proxy
    ├── public/
    │   └── favicon.svg
    └── src/
        ├── App.jsx                  # React Router v7 routes & auth/guest guards
        ├── index.css                # Tailwind v4 @theme tokens, light-dark(), <dialog>, @container table
        ├── main.jsx                 # React 19 + Redux Provider entry
        ├── lib/
        │   ├── api.js               # Axios instance with credentials & token interceptor
        │   ├── constants.js         # Status/priority metadata, date/week/timer formatters
        │   ├── quickParser.js       # Natural-language parser (@date, !priority, #tag, ~estimate)
        │   └── theme.js             # System/Light/Dark preference + cross-tab storage sync
        ├── store/
        │   ├── index.js
        │   └── slices/
        │       ├── authSlice.js
        │       ├── pagesSlice.js
        │       ├── tasksSlice.js    # CRUD, bulk updates, duplicate, focus logging, optimistic UI
        │       └── uiSlice.js       # View mode, inspector, bulk selection, Focus Timer, undo toasts
        ├── components/
        │   ├── layout/
        │   │   ├── Sidebar.jsx
        │   │   ├── Topbar.jsx
        │   │   └── WorkspaceLayout.jsx
        │   ├── ui/
        │   │   ├── EmojiPickerPopover.jsx
        │   │   ├── ModalDialog.jsx  # Native <dialog> with light-dismiss fallback
        │   │   ├── NotionCheckbox.jsx
        │   │   └── ToastRegion.jsx  # aria-live notifications + 1-click Undo + email previews
        │   └── workspace/
        │       ├── BulkActionBar.jsx
        │       ├── CommandPaletteModal.jsx
        │       ├── CreatePageModal.jsx
        │       ├── FocusTimerPill.jsx
        │       ├── ShortcutsModal.jsx
        │       ├── SmartCaptureBar.jsx
        │       ├── TaskBoardView.jsx
        │       ├── TaskListView.jsx
        │       ├── TaskSidePeek.jsx
        │       ├── TaskTableView.jsx
        │       └── TaskWeekView.jsx
        └── pages/
            ├── auth/
            │   ├── AuthShell.jsx
            │   ├── ForgotPasswordPage.jsx
            │   ├── LoginPage.jsx
            │   ├── RegisterPage.jsx
            │   ├── ResetPasswordPage.jsx
            │   └── VerifyEmailPage.jsx
            └── workspace/
                ├── SettingsPage.jsx
                ├── TasksWorkspacePage.jsx
                └── TrashPage.jsx
```

</details>

---

## Design System & Accessibility

- **Color Architecture:** CSS `color-scheme: light dark` paired with `light-dark()` tokens — zero flash of wrong theme on page load, synchronized across browser tabs via the `storage` event, with an explicit 3-state selector (`System`, `Light`, `Dark`) in Settings.
  - **Light Palette:** Alabaster shell `#F3F4F7`, Crisp canvas `#FFFFFF`, Slate ink `#0F172A`, Hairline `#E6E8EF`, Electric Indigo accent `#4F46E5`.
  - **Dark Palette:** Midnight shell `#0C0F14`, Obsidian canvas `#131720`, Slate ink `#F1F5F9`, Hairline `#232A38`, Indigo accent `#6366F1`.
- **Typography:** `Plus Jakarta Sans` (display headers & navigation), `Inter` (UI & notes), `JetBrains Mono` (timers, counts, keyboard hints).
- **Accessibility First:** Semantic landmarks (`<aside>`, `<nav>`, `<header>`, `<main>`), skip-to-content link, native `<dialog>` modals with top-layer scroll containment and light-dismiss fallback, accessible `aria-selected` tab indicators, `@container`-responsive semantic tables, `:focus-visible` rings, `aria-live="polite"` toasts, and `prefers-reduced-motion` support.

---

## Production Build & Deployment

### Build & Run

```bash
# 1. Build optimized static frontend bundle (outputs to frontend/dist/)
npm --prefix frontend run build

# 2. Preview production frontend build locally
npm --prefix frontend run preview

# 3. Start backend in production mode
cd backend
NODE_ENV=production npm start
```

### Deployment Checklist
- [ ] Set `NODE_ENV=production` and `USE_MEMORY_DB=false` in `backend/.env`
- [ ] Configure a persistent production `MONGO_URI` (e.g. MongoDB Atlas)
- [ ] Replace `JWT_SECRET` with a cryptographically random 32+ character string
- [ ] Configure production SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`)
- [ ] Set `CLIENT_URL` (backend) and `VITE_API_URL` (frontend) to your deployed HTTPS URLs

---

## Troubleshooting

<details>
<summary><strong>Port 5000 or 5173 is already in use</strong></summary>

Change `PORT` in `backend/.env` (and update `VITE_API_URL` in `frontend/.env` + `proxy` target in `frontend/vite.config.js`), or stop the existing process occupying the port.

</details>

<details>
<summary><strong>Reset local embedded development database</strong></summary>

Stop the backend server and delete `backend/.local-mongodb/`. On the next `npm --prefix backend run dev`, a fresh database and demo workspace (`demo@notionbd.app` / `password123`) will be created automatically.

</details>

<details>
<summary><strong>Emails are not arriving in my real inbox</strong></summary>

When `SMTP_USER` and `SMTP_PASS` are empty in `backend/.env`, Nodemailer intentionally routes emails to an **Ethereal test inbox** and returns a clickable preview link in the in-app toast and backend console. Add real SMTP credentials in `backend/.env` to deliver to real inboxes.

</details>

---

<div align="center">
  <sub>Built with the MERN stack, Vite, Tailwind CSS v4, Redux Toolkit, React Router v7, and Nodemailer.</sub>
</div>
