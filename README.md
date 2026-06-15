# my-track (Orion API & Next.js Client)

A professional time, attendance, and travel tracking management application designed as a high-performance monorepo using **Turborepo**. The project integrates a React/Next.js frontend with an Express API backend, utilizing MSSQL databases, automated background cron jobs, and MSAL (Azure AD) authentication.

---

## 🏗️ Project Architecture & Tech Stack

This project is organized as a monorepo workspace managed by Turborepo:
* **Frontend App (`apps/main`)**: 
  - Framework: React 18, Next.js 13 (Pages router)
  - Styling: Material UI (MUI v5), Emotion
  - Language: TypeScript
  - Auth: Azure MSAL Browser & React integration (`@azure/msal-react`)
* **Backend App (`apps/api`)**:
  - Runtime & Framework: Node.js, Express (with TypeScript)
  - Query Builder & ORM: Knex.js & Objection.js
  - Database: MSSQL (Microsoft SQL Server)
  - Job Scheduler: Bree.js
  - Documentation: Swagger API (`swagger-jsdoc` & `swagger-ui-express`)
* **Shared Libraries (`packages/*`)**:
  - `packages/tsconfig`: Shared TypeScript configurations.
  - Submodule libraries: `packages/mmhe-core`, `packages/mmhe-client`, `packages/mmhe-server` (external dependencies for core models, server helper classes, and client logic).

---

## ✨ Features

### Frontend (`apps/main`)
* **Attendance Details**: Graphical dashboards and list view of employee attendance, login sessions, daily logs, and clock-ins.
* **Todo List / Workflow Actions**: Interactive approval dashboard showing active workflow audits, pending requests, approval delegation status, and historical logs.
* **Change Approver**: Simple workflow interface enabling users to submit requests to change their designated approver.
* **Reports Generator**:
  - Deductions and Payback Reports with Excel templates.
  - Time & Attendance PDF generation using custom layouts, logos, and audit trails.
  - Subcontractor attendance templates and reporting.
* **Master Setup & Settings**:
  - Excluded staff configurations (by grade, group, or employee list).
  - General settings (day-status, incomplete status, payroll configuration modals).
  - Notifications Center custom Rich Text editor (Quill) for custom automated notifications.

### Backend (`apps/api`)
* **REST API Endpoints**: Endpoints serving dashboards, daily tracks, approvals, user profiles, and master parameters.
* **Workflow Engine**: Custom state machine for handling submission, verification, approval, rejection, and delegation actions.
* **Cron & Background Migration Jobs**: Automated Bree jobs to send emails for incomplete logs, approval reminders, and migrate databases.
* **Knex Migrations & Database Models**: Relational structures for staffs, approvers, daily logs, travel tracks, leave tracks, and workflows.
* **Azure Blob Storage Client**: Upload helper configurations using `@azure/storage-blob` for report exports and templates.

---

## ⚙️ Environment Variables Required

You must create `.env` files in both application directories before running the services.

### 1. Backend (`apps/api/.env`)
Create `apps/api/.env` and define these parameters:
```env
# Server Config
PORT=8080
HOST_PROTOCOL=https
HOST=your-api-domain.com
NODE_ENV=production
CRON_ENV=production

# Security / Session
COOKIE_NAME=connect.sid
COOKIE_SECRET=your_secret_cookie_string
COOKIE_SAME_SITE=TRUE

# Primary MSSQL Database connection
DB_USER=your_db_username
DB_PASSWORD=your_db_password
DB_SERVER=your_db_host.database.windows.net
DB_NAME=your_db_name

# Integrations / Shared DB credentials (e.g. SMARTTIME, ELEAVE, TRAVEL, MYTIMESHEET)
COMMON_DB_USER=username
COMMON_DB_PASSWORD=password
COMMON_DB_SERVER=server_hostname
COMMON_DB_NAME=db_name
COMMON_DB_APPS_NAME=db_apps_name
COMMON_DB_SAP_NAME=db_sap_name

# Azure Active Directory OAuth Configuration (MSAL)
TENANTID=your-azure-tenant-id
CLIENTID=your-azure-client-id
CLIENTSECRET=your-azure-client-secret
EMAILFROM=no-reply@domain.com

# Azure Blob Storage Configuration
IMGACCOUNTNAME=your_storage_account_name
IMGACCOUNTKEY=your_storage_account_key
IMGCONTAINERNAME=container_name

# Integration tokens
MYTIMESHEET_TOKEN=your_jwt_auth_token
```

### 2. Frontend (`apps/main/.env` / `apps/main/.env.local`)
Create `apps/main/.env.local` and define these parameters:
```env
PORT=8080
NEXT_PUBLIC_HOST=your-app-domain.com
NEXT_PUBLIC_ORIGIN=https://your-app-domain.com
NEXT_PUBLIC_API_URL=https://your-app-domain.com/mytrack/api
NEXT_PUBLIC_ROOT_API_URL=https://your-app-domain.com/api

# Azure Active Directory Config (Client-side)
NEXT_PUBLIC_AZURE_TENANT_ID=your-azure-tenant-id
NEXT_PUBLIC_AZURE_CLIENT_ID=your-azure-client-id

# Cryptographic / Application secret key
NEXT_PUBLIC_SECRET_KEY=application_secret_key
```

---

## 🚀 Installation & Local Development

### Prerequisites
* **Node.js** (v14.0.0 or later, package manager: `npm@8.18.0` or later)
* **Git** installed on your system

### 1. Clone the repository and update submodules
To get the project and its core libraries, clone the repo recursively:
```bash
git clone <your-repository-url>
cd my-track
git submodule update --init --recursive
```

### 2. Install all dependencies
Run this at the root directory to install packages for all packages/apps in the workspace:
```bash
npm install
```

### 3. Running the App
* **Development mode** (Runs both Next.js frontend and Express backend concurrently in parallel using Turborepo):
  ```bash
  npm run dev
  ```
* **Build codebases**:
  ```bash
  npm run build
  ```
* **Individual Run Commands**:
  - Run Express API:
    ```bash
    npm run start-api
    ```
  - Run Next.js Frontend:
    ```bash
    npm run start-main
    ```

---

## 📖 API Documentation

The Express API is documented using Swagger. Once the backend server is running, you can access the interactive Swagger UI at:
* **Interactive API Reference**: `https://<api-host>/mytrack/api-docs`

---

## 🐳 Docker & PM2 Deployment

The application features preconfigured Docker builds and PM2 ecosystem setups:
* **PM2 Configs**: 
  - API Runner: [ecosystem-api.config.js](ecosystem-api.config.js)
  - Frontend Runner: [ecosystem-app.config.js](ecosystem-app.config.js)
* **Docker Deployment**: Refer to instructions inside the Docker file or deploy using:
  ```bash
  docker build -t your-registry.azurecr.io/my-track:latest .
  ```
