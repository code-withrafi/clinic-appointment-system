# CarePoint — Clinic Appointment System

A modern, responsive, role-based clinic appointment management platform designed to simplify healthcare scheduling and clinic operations.

CarePoint allows patients to discover doctors, explore medical specialties, book appointments, and manage their visits. Administrators can manage doctors, patients, appointments, and schedules through a centralized dashboard.

The platform also includes **Health-Bot**, an AI-powered clinic assistant that helps users navigate clinic services, understand appointment procedures, and find doctors.

Built with **React, TypeScript, Vite, Tailwind CSS, Supabase, and Python**.

---

## Features

### 1. Patient Experience

- Browse and search doctors.
- Filter doctors by medical specialty.
- View doctor profiles, biographies, and available information.
- Book appointments through a guided booking process.
- View personal appointment records.
- Cancel or reschedule appointments when supported.
- Access a personal dashboard.
- Manage account and profile information.

### 2. Admin Dashboard

- Dedicated administrator dashboard.
- Overview metrics and appointment statistics.
- Manage doctor records and specialties.
- Manage registered patients.
- View and manage appointments.
- Manage doctor schedules and availability.
- Block unavailable dates and holidays.
- Monitor appointment statuses.

### 3. Authentication and Authorization

- Email-based authentication using Supabase Auth.
- Patient and administrator roles.
- Protected routes and role-based navigation.
- Session restoration.
- Access restrictions for administrative pages.

### 4. Appointment Management

- Guided appointment booking.
- Doctor and specialty selection.
- Dynamic appointment slot selection.
- Appointment cancellation and rescheduling workflows.
- Appointment status management.

Supported appointment statuses include:

- Confirmed
- Completed
- Cancelled
- No-show

### 5. Health-Bot ML Assistant

CarePoint includes an integrated machine-learning-powered chatbot to assist patients with common clinic-related questions.

Features include:

- Natural-language message input.
- Intent classification using a Python ML backend.
- Appointment-related assistance.
- Doctor discovery assistance.
- Specialty recognition from user queries.
- Doctor information retrieval through Supabase.
- Suggested questions for common tasks.
- Navigation links to relevant CarePoint pages.
- Basic handling of unsupported requests and emergency-related messages.

Health-Bot is designed as a clinic navigation assistant, not a replacement for professional medical advice or emergency services.

### 6. UI / UX

- Responsive, mobile-first interface.
- Modern dashboard layouts.
- Tailwind CSS styling.
- Smooth page transitions and animations.
- Accessible form controls.
- Form validation and error handling.
- Lucide icons.
- Consistent CarePoint design system.

---

## Health-Bot ML Assistant

Health-Bot uses a separate Python backend to process messages and return predicted intents.

### Architecture

1. A patient submits a message through the React frontend.
2. The frontend sends the message to the FastAPI prediction endpoint.
3. The ML backend processes the message and predicts its intent.
4. The backend returns a structured JSON response.
5. The frontend generates an appropriate response based on the predicted intent.
6. For supported doctor-search requests, the frontend retrieves matching doctor records from Supabase.

### API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Backend root endpoint |
| GET | `/health` | Health-check endpoint |
| POST | `/predict` | Predict the intent of a message |

### Example Prediction Request

```json
{
  "message": "How can I book an appointment?"
}
```

The prediction endpoint returns structured information, including the predicted intent, confidence, handling status, and reason.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend Framework | React 19 |
| Programming Language | TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| Routing | React Router 7 |
| Backend / Database | Supabase |
| Database Engine | PostgreSQL |
| Authentication | Supabase Auth |
| Forms | React Hook Form |
| Validation | Zod |
| Icons | Lucide React |
| Animations | Motion |
| ML Backend | Python |
| API Framework | FastAPI |
| API Server | Uvicorn |
| Testing | Vitest |
| Deployment | Vercel |

---

## Application Architecture

CarePoint follows a frontend-and-backend architecture with separate services for application functionality and machine-learning inference.

```text
                    CAREPOINT
                        |
          +-------------+-------------+
          |                           |
     React Frontend               Supabase
       (Vite)                  (Backend Services)
          |                           |
    +-----+------+              +-----+------+
    |            |              |            |
 Patient UI   Admin UI       PostgreSQL   Supabase Auth
    |
    +----------------------+
    |                      |
 Doctor Search         Health-Bot UI
    |                      |
    |                 FastAPI Backend
    |                      |
    |                  ML Model
    |                      |
    +----------------------+
```

### Main Components

**Frontend**

Responsible for the user interface, routing, authentication state, appointment workflows, dashboards, and chatbot interactions.

**Supabase**

Provides authentication and PostgreSQL database services. The frontend accesses permitted records through the Supabase client and configured database security policies.

**Health-Bot Backend**

A separate FastAPI service responsible for receiving messages and returning ML-based intent predictions.

---

## Getting Started

### Prerequisites

Install the following tools before running the project:

- Node.js 20 or later
- npm
- Git
- A Supabase account and project
- Python (for the Health-Bot backend)
- A code editor such as Visual Studio Code

### 1. Clone the Repository

```bash
git clone https://github.com/code-withrafi/clinic-appointment-system.git
```

Navigate into the project directory:

```bash
cd clinic-appointment-system
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a local environment file:

```bash
cp .env.example .env.local
```

On Windows PowerShell, you can also create it using:

```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` and configure your Supabase credentials.

See [Environment Variables](#environment-variables) for details.

### 4. Start the Development Server

```bash
npm run dev
```

The frontend will normally be available at:

```text
http://localhost:5173
```

---

## Environment Variables

The frontend requires environment variables to connect to Supabase and the Health-Bot API.

Create a `.env.local` file in the repository root.

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://project-id.supabase.co
VITE_SUPABASE_ANON_KEY=supabase-anon-public-key

# Health-Bot API Configuration
VITE_API_URL=http://127.0.0.1:8000
```

### Variable Reference

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable/anon public key |
| `VITE_API_URL` | Base URL of the Health-Bot backend |

For local development, the Health-Bot API normally runs at `http://127.0.0.1:8000`.

For production, configure `VITE_API_URL` with the deployed Health-Bot backend URL.

**Important:** Never expose a Supabase service-role key, secret key, database password, or other private credentials in frontend environment variables. Variables prefixed with `VITE_` are included in the browser build.

---

## Health-Bot Backend Setup

The Health-Bot backend is maintained separately from the React frontend inside the `healthbot-ml` directory.

From the project root, `npm run dev` starts this backend together with the Vite dev server (via `concurrently`), and `npm run healthbot` starts it on its own. If the backend is unreachable, the chat widget answers with a built-in local classifier (`src/lib/healthbot-fallback.ts`) instead of failing, so the bot keeps working without the Python service.

The bot also handles symptom descriptions in English or Bangla (e.g. "আমার চামড়ায় চুলকানি") by suggesting a matching specialty and showing doctors from the database (`src/lib/symptomMap.ts`). Questions the intent classifier cannot answer are forwarded to Gemini through the `health-chat` Supabase Edge Function (`supabase/functions/health-chat/index.ts`), so the Gemini API key stays server-side. To enable it:

```bash
supabase login
supabase link --project-ref tunprlxpogdbdthhndrm
supabase secrets set GEMINI_API_KEY=<your-gemini-key>
supabase functions deploy health-chat
```

Without the secret the function is simply skipped and the local fallback answers instead.

The steps below cover the manual setup.

### 1. Navigate to the Backend

```bash
cd healthbot-ml
```

### 2. Create a Virtual Environment

```bash
python -m venv .venv
```

### 3. Activate the Environment

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks script execution, use an appropriate local execution-policy setting or activate the environment through another terminal.

### 4. Install Dependencies

```bash
pip install -r requirements.txt
```

### 5. Start the FastAPI Server

```bash
python -m uvicorn src.api:app --reload
```

The backend will normally be available at:

```text
http://127.0.0.1:8000
```

### 6. Test the API

Open the interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

You can also check the health endpoint:

```text
http://127.0.0.1:8000/health
```

---

## Available Scripts

### Frontend Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server and the Health-Bot API together |
| `npm run healthbot` | Start only the Health-Bot API (FastAPI, port 8000) |
| `npm run build` | Type-check and build the production application |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest test suite once |
| `npm run test:watch` | Run Vitest in watch mode |

### Backend Commands

| Command | Description |
|---|---|
| `python -m venv .venv` | Create a Python virtual environment |
| `pip install -r requirements.txt` | Install backend dependencies |
| `python -m uvicorn src.api:app --reload` | Start the FastAPI development server |

---

## Project Structure

```text
clinic-appointment-system/
│
├── public/
│   └── Static assets
│
├── src/
│   │
│   ├── components/
│   │   ├── home/
│   │   │   └── HealthBot.tsx
│   │   ├── layout/
│   │   └── ui/
│   │
│   ├── contexts/
│   │   └── Authentication and application contexts
│   │
│   ├── lib/
│   │   ├── Supabase client
│   │   ├── Doctor search utilities
│   │   └── Shared application utilities
│   │
│   ├── pages/
│   │   ├── admin/
│   │   └── patient/
│   │
│   ├── routes/
│   │   └── Protected route logic
│   │
│   ├── App.tsx
│   └── main.tsx
│
├── healthbot-ml/
│   ├── data/
│   ├── models/
│   ├── src/
│   │   └── api.py
│   ├── requirements.txt
│   └── pyproject.toml
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

The structure above describes the main application organization. Individual files and directories may evolve as development continues.

---

## Authentication and Security

CarePoint uses Supabase Auth for user authentication and PostgreSQL for persistent data storage.

Security considerations include:

- Authentication through Supabase Auth.
- Role-based access to patient and administrator functionality.
- Protected application routes.
- Database access controlled through Row Level Security (RLS) policies.
- Environment-based configuration.
- Separation of frontend configuration from private backend credentials.
- Validation of user input through form schemas.

Client-side route protection improves navigation and user experience but must not be treated as the only security boundary. Database policies and server-side authorization must enforce access restrictions.

---

## Key Design Decisions

### 1. Role-Based Architecture

Patient and administrator functionality are separated through role-aware navigation and protected routes. This keeps the application organized and makes role-specific functionality easier to maintain.

### 2. Supabase as the Data Layer

Supabase provides authentication and PostgreSQL database functionality, reducing the need to build a separate custom backend for the core clinic application.

### 3. Type-Safe Development

TypeScript provides static type checking and helps maintain consistency across components, application state, and data models.

### 4. Schema-Based Form Validation

React Hook Form and Zod support structured form handling and validation, improving consistency and reducing invalid user input.

### 5. Separate ML Backend

Health-Bot uses a dedicated Python/FastAPI backend for machine-learning inference. This separates ML processing from the React frontend and allows the services to be deployed independently.

### 6. Responsive Interface

Tailwind CSS provides responsive styling utilities to support different screen sizes, including desktop, tablet, and mobile devices.

---

## Future Improvements

Potential areas for further development include:

- Appointment email and notification integration.
- Advanced appointment analytics.
- Improved doctor availability management.
- Enhanced chatbot intent classification.
- Multilingual chatbot support.
- Improved mobile dashboard experience.
- Automated frontend and backend testing.
- Expanded reporting and administrative tools.

---

## License

Copyright © 2026 NexgenDev. All rights reserved. CarePoint is a proprietary, team-restricted project. Permission to use, copy, modify, or develop this software is granted only to authorized NexgenDev team members for academic, educational, and internal team purposes. Viewing the publicly available source code for learning or academic evaluation does not grant permission to use or modify it.

Any commercial use, production deployment, redistribution, sublicensing, resale, or incorporation into another product or service by individuals or organizations outside the authorized team is strictly prohibited without prior written permission from the copyright owner. Third-party libraries and dependencies remain subject to their respective licenses. This software is provided "AS IS", without warranty of any kind.


---

## Project Information

**Project Name:** CarePoint — Clinic Appointment System

**Repository:** [code-withrafi/clinic-appointment-system](https://github.com/code-withrafi/clinic-appointment-system)

**Frontend:** React + TypeScript + Vite

**Database and Authentication:** Supabase

**ML Backend:** Python + FastAPI

**Developed by:** Nexgendev

### Team Members and Responsibilities

| Team Member | Role | Primary Responsibilities |
|---|---|---|
| **Iftekhar Ibne Masud Rafi** | Full-Stack Developer / UI/UX Designer | Led end-to-end application development, including frontend, backend integration, database integration, and UI/UX design. |
| **Mahfujur Rahman Rakib** | ML Developer / Backend & Frontend Contributor | Developed the HealthBot ML component and contributed to backend & frontend improvements and polishing. |
| **Abdullah Al Tushar** | Project Manager / Analyst | Coordinated project activities, analyzed requirements, and supported project planning and documentation. |