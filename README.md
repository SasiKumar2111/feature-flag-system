# Feature Flag Management System

A multi-tenant feature flag system built as a monorepo. It has a Node.js backend and three React frontends — one for each user role.

The idea is simple: a Super Admin creates organizations, each org gets its own admins who manage feature flags, and end users can check which features are turned on for their org.

---

## How It Works

There are 3 roles in the system:

1. **Super Admin** — manages the platform. Creates orgs and assigns admins to them. Uses hardcoded credentials (no DB entry needed).
2. **Organization Admin** — manages feature flags for their org. Created by the Super Admin. Can create, edit, toggle, and delete flags.
3. **End User** — can sign up under an org and view all feature flags (enabled/disabled) for that org.

Each role has its own frontend app running on a different port. They share the same backend API.

---

## Project Structure

```
feature-flag-system/
├── BE/                     → Express + TypeScript backend (port 3000)
│   └── src/
│       ├── config/         → DB pool, JWT config, super admin creds
│       ├── controllers/    → Route handlers
│       ├── database/       → Schema init + role seeding
│       ├── interfaces/     → TypeScript types
│       ├── routes/         → Express routes
│       ├── services/       → Business logic (auth, orgs, flags)
│       └── utils/          → JWT helper, password hashing, logger
│
├── fe-super-admin/         → Super Admin UI (port 5173)
├── fe-admin/               → Org Admin UI (port 5174)
├── fe-user/                → End User UI (port 5175)
└── .gitignore
```

---

## Tech Stack

- Backend: Node.js, Express, TypeScript
- Frontend: React, TypeScript, Vite
- Database: MySQL
- Auth: Custom JWT (no third-party providers like Auth0 or Firebase)
- UI lib: Ant Design (used in fe-admin for modals/buttons only)

---

## Database Design

5 tables:

- **roles** — stores role definitions (super_admin, org_admin, end_user)
- **organizations** — org name, domain, is_active flag
- **users** — email, hashed password, org FK, role FK, is_active
- **feature_flags** — key, name, enabled status, scoped to an org, tracks created_by/updated_by
- **feature_flag_audit_log** — logs every create/toggle/update/delete with old and new values

Key design decisions:

- Roles are in a separate table (not an ENUM) so they can be extended without a migration.
- `ON DELETE RESTRICT` on users→orgs prevents accidental org deletion while it has users.
- Feature flags have a composite unique key on (feature_key, organization_id) — same key can exist in different orgs.
- Audit log captures who changed what and when, which is important for debugging production flag issues.

---

## Environment Setup

### Prerequisites

- Node.js 18+
- MySQL 8+

### 1. Backend

```bash
cd BE
cp .env.example .env    # edit if your MySQL creds differ
npm install
npm run dev             # starts on port 3000
```

The server auto-creates the database and tables on first run. No manual migration needed.

### 2. Super Admin Frontend

```bash
cd fe-super-admin
npm install
npm run dev             # starts on port 5173
```

### 3. Org Admin Frontend

```bash
cd fe-admin
npm install
npm run dev             # starts on port 5174
```

### 4. End User Frontend

```bash
cd fe-user
npm install
npm run dev             # starts on port 5175
```

---

## .env File (Backend)

```env
DB_HOST=localhost
DB_USER=
DB_PASSWORD=
DB_NAME=feature_flag_db
DB_PORT=3306
JWT_SECRET=change-this-to-a-random-string
JWT_EXPIRES_IN=7d
PORT=3000
NODE_ENV=development
```

---

## How to Use

### Step 1: Login as Super Admin

Go to `http://localhost:5173` and login with:

- Email: `admin@super.com`
- Password: `Admin@123`

### Step 2: Create an Organization

Click "+ Create Organization". Fill in the org name and at least one admin (email + password). You can add multiple admins using the "+ Add Another Admin" button.

### Step 3: Login as Org Admin

Go to `http://localhost:5174` and login with the admin credentials you just created.

You'll see the dashboard showing your org name. From here you can:

- Create feature flags (key + name + description)
- Toggle them on/off
- Edit name/description
- Delete flags
- Search flags by key or name

### Step 4: Sign up as End User

Go to `http://localhost:5175/signup`, pick the organization from the dropdown, and create an account.

After login, you'll see all feature flags for your org with their current status (enabled/disabled). You can search by key or name.

---

## API Overview

All endpoints are under `/api`.

### Auth

| Method | Path                  | Access | Description           |
| ------ | --------------------- | ------ | --------------------- |
| POST   | /auth/login           | Public | Returns JWT token     |
| POST   | /auth/end-user/signup | Public | End user registration |

### Organizations

| Method | Path                      | Access        | Description                  |
| ------ | ------------------------- | ------------- | ---------------------------- |
| POST   | /organizations            | Super Admin   | Create org with admins       |
| GET    | /organizations            | Super Admin   | List all orgs                |
| POST   | /organizations/:id/admins | Super Admin   | Add admin to existing org    |
| GET    | /organizations/public     | Public        | Org list for signup dropdown |
| GET    | /organizations/my-org     | Authenticated | Get current user's org name  |

### Feature Flags

| Method | Path                                   | Access               | Description               |
| ------ | -------------------------------------- | -------------------- | ------------------------- |
| POST   | /feature-flags                         | Org Admin            | Create flag               |
| GET    | /feature-flags                         | Org Admin            | List org's flags          |
| GET    | /feature-flags/search?search=term      | Org Admin            | Search flags (LIKE query) |
| PUT    | /feature-flags/:id                     | Org Admin            | Update flag               |
| DELETE | /feature-flags/:id                     | Org Admin            | Delete flag               |
| GET    | /feature-flags/user/all                | End User / Org Admin | All flags for org         |
| GET    | /feature-flags/user/search?search=term | End User / Org Admin | Search flags              |
| POST   | /feature-flags/check                   | End User / Org Admin | Check single flag status  |

---

## Security Notes

- Super Admin credentials are hardcoded (config-based). No database entry.
- Passwords are hashed with bcrypt before storing.
- JWT tokens contain userId, role, and organizationId. The role is read from the signed token — not from localStorage or any client-editable source.
- All flag mutations (create/update/delete) verify the organization_id from the token matches the flag's org — an admin from Org A cannot modify Org B's flags.
- Org Admin accounts are created by the Super Admin only. Open self-registration for admins is intentionally omitted as it would allow unauthorized access to any organization's data.
- Every flag change is logged in the audit table with who did it and what changed.

---

## Trade-offs & Decisions

- **Why no org admin self-signup?** Allowing anyone to register as an admin for any org is a security hole. Admins are onboarded by the Super Admin who controls org access.
- **Why three separate frontend apps?** The requirement explicitly asks for three separate applications. Each runs independently on its own port with its own build.
- **Why Ant Design only in fe-admin?** The admin dashboard needs modals and confirmations. The other two apps are simple enough with plain HTML/CSS.
- **Why audit logging?** In a feature flag system, knowing when a flag was toggled and by whom is critical for debugging production issues.
- **Why a roles table instead of ENUM?** ENUMs require a schema migration to add new roles. A table is extensible without downtime.

