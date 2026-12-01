# Venuza In

**A Modern Multi-Tenant SaaS Management Platform**

Venuza In is a centralized SaaS platform designed to help organizations manage their operations through a secure, scalable, and user-friendly environment.

The platform provides centralized administration, tenant management, role-based access control, user management, and organization-specific workspaces.

---

## Overview

Venuza In provides a structured environment for managing multiple organizations through a centralized platform.

### Core Capabilities

- Multi-Tenant Architecture
- Centralized Superadmin Dashboard
- Tenant Registration and Management
- Role-Based Access Control (RBAC)
- User and Account Management
- Secure Authentication and Authorization
- Organization-Specific Dashboards
- Subscription and Plan Management
- Notifications and Activity Tracking
- Analytics and Reporting
- Responsive User Interface
- Secure Data Management

---

## System Architecture

The application follows a modular architecture that separates presentation, business logic, authentication, and data management.

### Main Components

| Component | Responsibility |
|---|---|
| Frontend | User interface and dashboard management |
| Backend | Business logic and REST APIs |
| Database | Persistent application data |
| Authentication | Login and session management |
| Authorization | Role and permission management |
| Admin Module | Platform-wide administration |
| Tenant Module | Organization-specific operations |

---

## Project Structure

The application follows a modular and maintainable folder structure.

```text
Venuza-In/
│
├── public/
│   ├── assets/
│   └── favicon.ico
│
├── src/
│   ├── assets/
│   ├── components/
│   ├── layouts/
│   ├── pages/
│   │   ├── auth/
│   │   ├── superadmin/
│   │   └── tenant/
│   │
│   ├── routes/
│   ├── services/
│   ├── hooks/
│   ├── contexts/
│   ├── utils/
│   ├── types/
│   ├── constants/
│   ├── styles/
│   ├── App.tsx
│   └── main.tsx
│
├── docs/
│   ├── SUPERADMIN_USER_MANUAL.md
│   ├── TENANT_USER_MANUAL.md
│   ├── SYSTEM_ARCHITECTURE.md
│   └── API_DOCUMENTATION.md
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

*Note: This is the intended frontend and documentation structure. Update it to match the actual repository and backend structure.*

---

## User Roles

### 1. Superadmin

The Superadmin has centralized administrative access to the platform.

Responsibilities:

- Manage all registered tenants.
- Create, update, activate, and deactivate tenants.
- Manage platform users and permissions.
- Configure subscription plans.
- Monitor platform activity.
- Access platform-level analytics.
- Manage system configurations.
- Review audit logs.

### 2. Tenant Admin

Tenant administrators manage their respective organizations.

Responsibilities:

- Manage organization information.
- Invite and manage users.
- Assign roles and permissions.
- Access tenant-specific dashboards.
- Monitor organizational activity.
- Manage available modules and settings.
- Access reports and analytics.

### 3. Tenant User

Tenant users access the features and resources permitted by their assigned roles.

---

## Installation and Setup

### Prerequisites

- Node.js (LTS)
- npm
- Git
- Backend and database services configured for the application

### Clone Repository

```bash
git clone <repository-url>
cd Venuza-In
```

### Install Dependencies

```bash
npm install
```

### Environment Configuration

Create a `.env` file using the provided example:

```bash
cp .env.example .env
```

Configure the required environment variables.

### Start Development Server

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

---

## Superadmin Access

Superadmin access is provisioned through the authorized administrative setup process.

| Field | Details |
|---|---|
| Portal | Platform Administration |
| Login URL | <Application URL>/login |
| Email | Configured Superadmin Email |
| Password | Provisioned through secure setup |
| Role | Superadmin |

**Security:** Initial credentials must be generated through a secure provisioning process. Change the temporary password after the first login.

Never store production passwords, API keys, or database credentials in this repository.

---

## Documentation

Detailed user documentation is maintained separately.

| Document | Description |
|---|---|
| Superadmin User Manual | Platform administration, tenant management, configuration and monitoring |
| Tenant User Manual | Organization management, users, roles, dashboards and reports |
| System Architecture | Application architecture and module relationships |
| API Documentation | API endpoints, request formats and responses |

---

## Environment Variables

Maintain application configuration through environment variables.

Example `.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Add other variables only when required by the actual application.

Do not commit `.env` files containing sensitive credentials.

---

## Security

Venuza In follows security-focused development practices:

- Role-based access control.
- Tenant-level data isolation.
- Secure authentication.
- Input validation.
- Protected administrative operations.
- Environment-based configuration.
- Secure credential management.
- Controlled access to application resources.

---

## Development Guidelines

- Follow modular development practices.
- Reuse existing components and services.
- Maintain consistent coding standards.
- Validate all user inputs.
- Preserve tenant data isolation.
- Follow established API contracts.
- Test changes before deployment.

---

## License

Copyright © Venuza In.

All rights reserved unless otherwise specified in the applicable license agreement.

---

**Venuza In — One Platform. Multiple Organizations. Centralized Control.**
