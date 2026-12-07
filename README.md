<div align="center">

# NotionBD

### A Faster, Calmer, Modern Task Workspace Built with the MERN Stack

[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.6-764ABC?style=flat-square&logo=redux&logoColor=white)](https://redux-toolkit.js.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Nodemailer](https://img.shields.io/badge/Nodemailer-SMTP_%2B_Ethereal-4F46E5?style=flat-square)](https://nodemailer.com/)

*Clean, keyboard-first task management split into dedicated **`frontend/`** and **`backend/`** applications — combining Notion-level flexibility with Linear-grade speed.*

</div>

---

## Highlights — Why NotionBD?

| Capability | What Makes It Faster & Friendlier |
| :--- | :--- |
| **Natural-Language Quick Capture** | Press `N` anywhere and type `Ship hero section @today !high #ui ~30m` — due date, priority, tags, and time estimate parse live into preview chips before you press Enter. |
| **4 Synchronized Views (`1`–`4`)** | Switch seamlessly between **List** (with inline expandable subtasks), **Kanban Board** (drag-and-drop columns), **7-Day Week Planner** (drag tasks across days to timebox), and **Responsive Table**. |
| **Built-In Focus Timer** | Launch a live Pomodoro/Focus countdown from any task card, row, or inspector — keeps running across views and logs focused minutes directly to MongoDB. |
| **My Day Dashboard & Overdue Rescue** | Interactive metric cards (`Total`, `In Progress`, `Overdue`, `Completed`), a daily completion ring, and a 1-click **"Reschedule all to Today"** banner for overdue items. |
| **Multi-Select Bulk Action Dock** | Select multiple tasks to mark done, reschedule, reprioritize, move across spaces, or trash in one atomic request. |
| **Tactile Task Inspector & Undo** | Clickable segmented status/priority pills, checklist progress bar, auto-saving notes, 1-click duplicate, and instant **Undo** toasts when moving tasks to Trash. |
| **Full Nodemailer Email Flows** | Branded HTML emails for account verification, password reset, single-task reminders, and on-demand Daily Focus Digests — with automatic Ethereal preview links in development. |
| **Zero-Config Local Persistence** | Connects to `MONGO_URI` (MongoDB Atlas or local MongoDB) and automatically falls back to disk-backed embedded WiredTiger MongoDB in development so data survives restarts out of the box. |

---

## Tech Stack

### 1. Frontend (`frontend/`)
- **Framework & Bundler:** React 19 + Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`, CSS-first `@theme` tokens, `light-dark()` System/Light/Dark theming)
- **State Management:** Redux Toolkit (`authSlice`, `pagesSlice`, `tasksSlice`, `uiSlice`) with instant optimistic updates
- **Routing:** React Router DOM v7 (protected workspace routes + guest auth routes)
- **HTTP & Icons:** Axios (with JWT interceptor & credentials) + Lucide React

### 2. Backend (`backend/`)
- **Runtime & Server:** Node.js (ESM) + Express 4.21
- **Database:** MongoDB + Mongoose 8 (with `mongodb-memory-server` persistent WiredTiger fallback for local dev)
- **Auth & Security:** JWT (`jsonwebtoken`, httpOnly cookie + Bearer header), `bcryptjs`, Helmet, CORS, `express-rate-limit`, Zod request validation
- **Email & Config:** Nodemailer + `dotenv`

---

## Project Structure

```text
NotionBD/
├── README.md
├── backend/
│   ├── .env                         # Local backend environment variables
│   ├── .env.example                 # Template for production / team setup
│   ├── package.json
│   └── src/
│       ├── app.js                   # Express app, security middleware, route mounts
│       ├── server.js                # Entry point, DB connect, demo seed, graceful shutdown
│       ├── config/
│       │   ├── db.js                # MongoDB / Atlas + persistent local WiredTiger fallback
│       │   └── env.js               # Typed dotenv configuration
│       ├── controllers/
│       │   ├── authController.js    # Register, login, profile, verify, forgot/reset password
│       │   ├── pageController.js    # Spaces CRUD + aggregated task counts
│       │   └── taskController.js    # Tasks CRUD, bulk, reorder, duplicate, focus, subtasks, emails
│       ├── middleware/
│       │   ├── auth.js              # JWT cookie + Bearer auth guard
│       │   └── errorHandler.js      # Zod, CastError, duplicate key & 404 handlers
│       ├── models/
│       │   ├── User.js
│       │   ├── Page.js
│       │   └── Task.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── pageRoutes.js
│       │   └── taskRoutes.js
│       ├── services/
│       │   ├── mailer.js            # Nodemailer transporter + minimal HTML email templates
│       │   └── seedWorkspace.js     # Starter workspace & dev demo account seeder
│       └── utils/
│           └── token.js             # JWT sign/verify & cookie helpers
│
└── frontend/
    ├── .env                         # Vite API URL & app config
    ├── .env.example
    ├── index.html                   # FOUC-free color-scheme bootstrap + fonts
    ├── package.json
    ├── vite.config.js               # Vite + React + Tailwind CSS v4 plugin + dev proxy
    └── src/
        ├── App.jsx                  # React Router v7 routes & auth guards
        ├── main.jsx                 # Redux Provider root
        ├── index.css                # Design tokens, dark/light scheme, native <dialog>, responsive table
        ├── lib/
        │   ├── api.js               # Axios instance & auth token interceptor
        │   ├── constants.js         # Status, priority, accents, date & countdown helpers
        │   ├── quickParser.js       # Natural-language parser (@date, !priority, #tag, ~estimate)
        │   └── theme.js             # System / Light / Dark controller + cross-tab storage sync
        ├── store/
        │   ├── index.js             # Configured Redux store
        │   └── slices/
        │       ├── authSlice.js
        │       ├── pagesSlice.js
        │       ├── tasksSlice.js
        │       └── uiSlice.js       # Views, inspector, bulk selection, Focus Timer, undo toasts
        ├── components/
        │   ├── layout/
        │   │   ├── Sidebar.jsx
        │   │   ├── Topbar.jsx
        │   │   └── WorkspaceLayout.jsx
        │   ├── ui/
        │   │   ├── EmojiPickerPopover.jsx
        │   │   ├── ModalDialog.jsx  # Accessible native <dialog> with light-dismiss fallback
        │   │   ├── NotionCheckbox.jsx
        │   │   └── ToastRegion.jsx  # Live announcements + 1-click Undo + email preview links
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

---

## Quick Start

### Prerequisites
- **Node.js** `v18+` (tested on `v24.x`) and **npm** `v9+`
- *(Optional)* MongoDB Atlas URI or local MongoDB server — if none is running, the backend automatically persists data locally in `backend/.local-mongodb`.

### 1. Install Dependencies
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Start Both Servers
Open two terminals from the project root:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev
```

```bash
# Terminal 2 — Frontend App (http://localhost:5173)
cd frontend
npm run dev
```

### 3. Sign In Immediately
Open **http://localhost:5173** and either:
- Click **Try Demo Workspace (1-Click)** (`demo@notionbd.app` / `password123`), **or**
- Click **Create your free workspace** to register your own account with an automatically seeded starter workspace.

---

## Environment Variables

### Backend (`backend/.env`)
Copy from [backend/.env.example](backend/.env.example):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | `development` or `production` |
| `PORT` | `5000` | Express API port |
| `CLIENT_URL` | `http://localhost:5173` | Allowed frontend origin(s) for CORS & email links |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/notionbd` | MongoDB Atlas or local MongoDB connection URI |
| `USE_MEMORY_DB` | `true` | Enables persistent local WiredTiger fallback in dev when `MONGO_URI` is unreachable |
| `JWT_SECRET` | *(dev secret)* | Long random signing secret for JWT tokens (**change in production**) |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `SMTP_HOST` | `smtp.gmail.com` | Nodemailer SMTP host |
| `SMTP_PORT` | `587` | SMTP port (`465` for SSL, `587` for STARTTLS) |
| `SMTP_SECURE` | `false` | `true` for port `465`, otherwise `false` |
| `SMTP_USER` | *(empty)* | SMTP username — leave empty in dev to auto-use Ethereal preview links |
| `SMTP_PASS` | *(empty)* | SMTP password / App Password |
| `SMTP_FROM` | `"NotionBD Workspace <no-reply@notionbd.app>"` | Sender header for outgoing emails |

### Frontend (`frontend/.env`)
Copy from [frontend/.env.example](frontend/.env.example):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL for backend API requests |
| `VITE_APP_NAME` | `NotionBD` | Workspace application display name |

---

## Keyboard Shortcuts & Smart Syntax

### Workspace Shortcuts
| Key | Action |
| :--- | :--- |
| `Ctrl + K` / `⌘ + K` | Open Command Palette (search tasks/spaces, switch views, or create tasks) |
| `N` | Focus Smart Quick-Capture Bar |
| `1` / `2` / `3` / `4` | Switch layout: **List**, **Board**, **Week Planner**, **Table** |
| `B` | Collapse or expand left sidebar |
| `?` | Open Keyboard Shortcuts & Syntax guide |
| `Esc` | Close inspector/modal or clear bulk task selection |

### Quick-Capture Tokens
| Syntax | Result |
| :--- | :--- |
| `@today`, `@tomorrow`, `@fri`, `@2026-12-15` | Schedules due date automatically |
| `!urgent`, `!high`, `!medium`, `!low` (or `p1`–`p4`) | Sets task priority inline |
| `#design`, `#backend`, `#focus` | Attaches tags (up to 6 inline) |
| `~25m`, `~1h`, `~1.5h` | Sets time estimate for Focus Timer & Week Planner |

---

## REST API Reference

Base URL: `http://localhost:5000/api`

### Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/health` | No | Server, database mode, and Nodemailer transport diagnostics |

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/auth/register` | No | Create account, seed starter workspace, send verification email |
| `POST` | `/auth/login` | No | Authenticate and issue JWT (httpOnly cookie + JSON token) |
| `POST` | `/auth/logout` | No | Clear authentication cookie |
| `GET` | `/auth/me` | Yes | Fetch authenticated user profile |
| `PATCH` | `/auth/profile` | Yes | Update display name, reminder preference, and UI preferences |
| `POST` | `/auth/verify-email` | No | Verify email address with token |
| `POST` | `/auth/resend-verification` | Yes | Resend verification email via Nodemailer |
| `POST` | `/auth/forgot-password` | No | Send password reset email via Nodemailer |
| `POST` | `/auth/reset-password` | No | Reset password with valid reset token |

### Spaces (Pages)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/pages` | Yes | List user spaces with aggregated open/done task counts |
| `POST` | `/pages` | Yes | Create space (`title`, `icon`, `accentColor`, `cover`, `description`, `defaultView`) |
| `PATCH` | `/pages/:id` | Yes | Update space metadata, cover, accent, favorite, or default layout |
| `DELETE` | `/pages/:id` | Yes | Delete space and safely move its tasks to Trash |

### Tasks, Subtasks, Bulk, Focus & Emails
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/tasks` | Yes | Query tasks (supports `view`, `page`, `status`, `priority`, `tag`, `search`, `includeTrashed`) |
| `POST` | `/tasks` | Yes | Create task with status, priority, dueDate, estimateMinutes, tags, subtasks |
| `GET` | `/tasks/:id` | Yes | Get single task details |
| `PATCH` | `/tasks/:id` | Yes | Update task properties, notes, schedule, or page assignment |
| `PATCH` | `/tasks/reorder` | Yes | Batch reorder tasks across Kanban columns or lists |
| `PATCH` | `/tasks/bulk` | Yes | Bulk update status, priority, dueDate, page, or trash state for selected IDs |
| `POST` | `/tasks/:id/duplicate` | Yes | Duplicate task (with subtasks reset) |
| `POST` | `/tasks/:id/focus-session` | Yes | Log focused minutes to a task (and optionally mark it done) |
| `POST` | `/tasks/:id/subtasks` | Yes | Add checklist subtask |
| `PATCH` | `/tasks/:id/subtasks/:subId` | Yes | Toggle or edit subtask |
| `DELETE` | `/tasks/:id/subtasks/:subId` | Yes | Remove subtask |
| `POST` | `/tasks/:id/remind` | Yes | Send single-task reminder email via Nodemailer |
| `POST` | `/tasks/digest` | Yes | Send Daily Focus Digest summary email via Nodemailer |
| `PATCH` | `/tasks/:id/trash` | Yes | Soft-delete task to Trash |
| `PATCH` | `/tasks/:id/restore` | Yes | Restore task from Trash |
| `DELETE` | `/tasks/:id` | Yes | Permanently delete single task |
| `DELETE` | `/tasks/trash/empty` | Yes | Permanently clear all items in Trash |

---

## Production Build & Deployment

### Build Frontend
```bash
cd frontend
npm run build
# Outputs static bundle to frontend/dist/
```

### Run Backend in Production
```bash
cd backend
NODE_ENV=production npm start
```

### Production Checklist
1. Set `NODE_ENV=production` and `USE_MEMORY_DB=false` in `backend/.env`.
2. Provide a production `MONGO_URI` (e.g. MongoDB Atlas).
3. Generate a strong random `JWT_SECRET` (at least 32 bytes).
4. Configure real SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) for Nodemailer.
5. Point `CLIENT_URL` (backend) and `VITE_API_URL` (frontend) to your deployed domains.

---

## License

Built for personal productivity and portfolio deployment. Customize freely to fit your workflow.
#   N o t i o n B D  
 