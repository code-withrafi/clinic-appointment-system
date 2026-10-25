# Clinic Appointment System

A modern, role-based web application for scheduling and managing clinic appointments. Patients can discover doctors, view profiles, and book visits; administrators can manage doctors, patients, schedules, and appointments from a centralized dashboard.

Built with **React**, **TypeScript**, **Vite**, and **Supabase**.

---

## Features

- **Patient Experience**
  - Browse and search doctors by specialty
  - View detailed doctor profiles
  - Book appointments through a guided form
  - Access a personal dashboard to manage visits and profile

- **Admin Experience**
  - Dedicated admin dashboard with overview metrics
  - Manage appointments, doctors, patients, and schedules
  - Role-protected routes and navigation

- **Authentication & Authorization**
  - Secure email-based authentication powered by Supabase Auth
  - Role-based access control for patients and administrators
  - Protected routes with automatic session restoration

- **UI / UX**
  - Responsive, mobile-first design with Tailwind CSS
  - Smooth page transitions and scroll-reveal animations
  - Accessible form validation with React Hook Form and Zod

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | React 19 + TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| Routing | React Router 7 |
| Backend / Auth | Supabase (PostgreSQL + Auth) |
| Forms | React Hook Form + Zod |
| Icons | Lucide React |
| Animations | Motion |
| Testing | Vitest |

---

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm (or pnpm / yarn)
- A Supabase project with the required database schema and authentication enabled

### Installation

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/your-org/clinic-appointment-system.git
   cd clinic-appointment-system
   npm install
   ```

2. Configure environment variables:

   ```bash
   cp .env.example .env.local
   ```

   Then fill in your Supabase credentials:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

   The application will be available at `http://localhost:5173` by default.

---

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the project |
| `npm test` | Run the Vitest test suite once |
| `npm run test:watch` | Run Vitest in watch mode |

---

## Project Structure

```
clinic-appointment-system/
├── public/                 # Static assets
├── src/
│   ├── components/         # Reusable UI and page sections
│   │   ├── home/           # Landing page sections
│   │   ├── layout/         # Layout shell, navigation, footer
│   │   └── ui/             # Generic UI primitives
│   ├── contexts/           # React context providers (auth, etc.)
│   ├── lib/                # Utilities, Supabase client, data access
│   ├── pages/              # Top-level route components
│   │   ├── admin/          # Admin dashboard pages
│   │   └── patient/        # Patient dashboard pages
│   ├── routes/             # Route guards and protected-route logic
│   ├── App.tsx             # Application router
│   └── main.tsx            # Entry point
├── .env.example            # Environment variable template
├── package.json
├── tsconfig.*.json
├── vite.config.ts
└── README.md
```

---

## Key Design Decisions

- **Role-based routing**: `ProtectedRoute` supports both generic authenticated access and admin-only access, keeping sensitive views decoupled from page components.
- **Supabase as the data layer**: Authentication and relational data live in Supabase, minimizing custom backend work while maintaining security through Row Level Security (RLS).
- **Type-safe forms**: Form inputs are validated with Zod schemas and managed by React Hook Form for a consistent, accessible user experience.
- **Appointment state machine**: `appointment-utils.ts` encodes valid status transitions and overlap rules, ensuring business logic remains testable and reusable.

---

## License

This project is private and intended for internal or educational use unless otherwise specified.
