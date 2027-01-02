# FastAPI Inventory

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/v1/health` | Public | Service health |
| GET | `/api/v1/marketplace/venues` | Public | Search published, approved venues |
| GET | `/api/v1/marketplace/venues/{slug}` | Public | Read one published venue |
| GET | `/api/v1/marketplace/catalog` | Public | Read amenities and plans |
| GET | `/api/v1/account` | Bearer token | Read the authenticated account context |

Existing TanStack server functions still provide authenticated owner, admin, and write workflows during the controlled migration.
