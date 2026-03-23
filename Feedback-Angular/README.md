# SurveyFlow — Angular 21 Frontend

Production-grade frontend for the Feedback/Survey Management System, built against the provided .NET backend.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Angular CLI 19+
- .NET backend running at `https://localhost:5001`

### Install & Run

```bash
npm install
ng serve
# Open http://localhost:4200
```

### Build for Production

```bash
ng build --configuration production
```

---

## 🏗️ Architecture

```
src/app/
├── core/
│   ├── interceptors/
│   │   ├── jwt.interceptor.ts        # Attaches Bearer token to every request
│   │   └── error.interceptor.ts      # Maps HTTP errors → toast messages
│   ├── guards/
│   │   └── auth.guard.ts             # authGuard, adminGuard, publicGuard
│   └── services/
│       ├── auth.service.ts           # JWT decode, signals-based auth state
│       ├── survey.service.ts
│       ├── question.service.ts
│       ├── response.service.ts
│       ├── analytics.service.ts
│       ├── user.service.ts
│       └── toast.service.ts
├── shared/
│   ├── models/index.ts               # All TypeScript interfaces
│   └── components/
│       ├── shell/                    # App layout: sidebar + header
│       ├── toast-container/          # Global toast notifications
│       └── not-found/                # 404 page
└── features/
    ├── auth/
    │   ├── login/                    # Reactive login form
    │   └── register/                 # Reactive register form
    ├── dashboard/                    # Stats cards + Chart.js line chart
    ├── surveys/
    │   ├── list/                     # Survey cards with filters/pagination/actions
    │   ├── detail/                   # Create/edit survey form
    │   └── builder/                  # Question manager (CRUD + inline edit)
    ├── public-survey/                # Public survey response UI (one-per-screen)
    ├── responses/                    # Paginated responses table + expand rows
    ├── analytics/                    # Charts: line, doughnut, rating, text answers
    └── admin/                        # User management (Admin only)
```

---

## 🔐 Authentication

- JWT token stored in `localStorage` under key `fsm_token`
- Token decoded client-side (no extra API call) using `atob()`
- Claims extracted:
  - `NameIdentifier` → `userId`
  - `Name` → `username`
  - `Email` → `email`
  - `Role` → `role`
  - `exp` → expiry
- Auto-login on app startup: token validated from storage
- Auto-logout if token is expired (checked on every HTTP request)
- Auth state managed with Angular Signals (`signal<AuthUser | null>`)

---

## 🌐 Backend API Base URL

```
https://localhost:5001/api
```

Change in `src/environments/environment.ts`.

---

## 📋 Features

| Feature | Details |
|---|---|
| Auth | Login, Register, JWT decode, auto-login, auto-logout on expiry |
| Survey List | Card grid, search, status filter, pagination, publish/unpublish/close/delete |
| Survey Builder | Add/edit/delete questions, inline editing, all 5 question types, sticky publish bar |
| Public Survey | Token-based access, one question per screen, progress bar, required validation |
| Responses | Paginated table, expandable rows with full answer details |
| Analytics | Line chart (timeline), doughnut chart (option distribution), rating avg, text list |
| Export | CSV + Excel file download (blob trigger) |
| Admin Panel | User list, role toggle (Admin↔Creator), delete with confirmation |
| Error Handling | Interceptor maps 400/401/403/404/409/500 to toast messages |
| UI | Tailwind CSS, responsive, mobile sidebar drawer, loading skeletons, toast notifications |

---

## 🧩 Question Types

| Type | Input |
|---|---|
| ShortText | Single-line text input |
| LongText | Textarea |
| SingleChoice | Radio buttons from options |
| MultipleChoice | Checkboxes from options |
| RatingScale | 1–5 star rating buttons |

---

## 🔄 Survey Status Flow

```
Draft → (Publish) → Active → (Close) → Closed
Active → (Unpublish) → Draft
```

- **Draft**: Editable, builder accessible, can be deleted
- **Active**: Accepts responses, can unpublish or close
- **Closed**: Read-only, analytics/responses viewable

---

## 🎨 Design System

- **Font**: DM Sans (Google Fonts)
- **Colors**: Indigo brand palette + slate surface palette
- **Status Colors**: Gray=Draft, Green=Active, Red=Closed
- **Components**: `.card`, `.btn-primary`, `.btn-secondary`, `.badge-*`, `.input`, `.label`
- **Animations**: `fade-in`, `slide-up`

---

## 🔧 Tech Stack

- Angular 19 (standalone components, no NgModules)
- Angular Signals (state management)
- RxJS (HTTP, async)
- Tailwind CSS 3
- Chart.js 4
- Angular Router (lazy loading)
- TypeScript strict mode

---

## 📝 Notes

- Register always creates `Creator` role (backend enforced)
- Admin account is seeded by backend: `admin@feedbackapp.com` / `Admin@123`
- Questions can only be added/edited in `Draft` surveys
- Public survey responses submitted via `publicToken` (no auth required if `allowAnonymous=true`)
