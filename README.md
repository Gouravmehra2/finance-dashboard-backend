# Finance Dashboard Backend

A role-based REST API backend for a finance dashboard system built with **Node.js**, **Express**, and **SQLite**.

---

## Tech Stack

| Layer       | Choice                          |
|-------------|----------------------------------|
| Runtime     | Node.js                          |
| Framework   | Express.js                       |
| Database    | SQLite via `better-sqlite3`      |
| Auth        | JWT (`jsonwebtoken`)             |
| Passwords   | `bcryptjs`                       |
| Validation  | `express-validator`              |
| Rate Limit  | `express-rate-limit`             |

---

## Setup

```bash
cd finance-dashboard
npm install
npm start         # production
npm run dev       # development with nodemon
```

Server runs on `http://localhost:3000`

A default admin account is seeded on first run:
- Email: `admin@finance.com`
- Password: `Admin@123`

---

## Project Structure

```
finance-dashboard/
├── server.js                   # Entry point
├── finance.db                  # SQLite database (auto-created)
└── src/
    ├── db.js                   # DB init + schema
    ├── middleware/
    │   ├── auth.js             # JWT authentication
    │   └── roles.js            # Role-based access control
    ├── routes/
    │   ├── auth.js
    │   ├── users.js
    │   ├── records.js
    │   └── dashboard.js
    ├── controllers/            # Request/response handling
    ├── services/               # Business logic
    │   ├── authService.js
    │   ├── userService.js
    │   ├── recordService.js
    │   └── dashboardService.js
```

---

## Role Model

| Role     | Records (R/W) | Dashboard | User Management |
|----------|---------------|-----------|-----------------|
| viewer   | Read only     | No        | No              |
| analyst  | Read + Create | Yes       | No              |
| admin    | Full access   | Yes       | Full access     |

---

## API Reference

### Auth

| Method | Endpoint       | Access | Description              |
|--------|----------------|--------|--------------------------|
| POST   | /api/auth/login | Public | Login, returns JWT token |
| GET    | /api/auth/me    | Any    | Get current user info    |

**Login request:**
```json
{ "email": "admin@finance.com", "password": "Admin@123" }
```

**Login response:**
```json
{
  "token": "<jwt>",
  "user": { "id": 1, "name": "System Admin", "email": "...", "role": "admin" }
}
```

Use the token in all subsequent requests:
```
Authorization: Bearer <token>
```

---

### Users (Admin only)

| Method | Endpoint        | Description          |
|--------|-----------------|----------------------|
| GET    | /api/users      | List all users       |
| GET    | /api/users/:id  | Get user by ID       |
| POST   | /api/users      | Create user          |
| PATCH  | /api/users/:id  | Update name/role/status |
| DELETE | /api/users/:id  | Delete user          |

**Create user body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "secret123",
  "role": "analyst"
}
```

**Update user body (all fields optional):**
```json
{ "role": "viewer", "status": "inactive" }
```

---

### Financial Records

| Method | Endpoint          | Access   | Description                  |
|--------|-------------------|----------|------------------------------|
| GET    | /api/records      | viewer+  | List records (with filters)  |
| GET    | /api/records/:id  | viewer+  | Get single record            |
| POST   | /api/records      | analyst+ | Create record                |
| PATCH  | /api/records/:id  | admin    | Update record                |
| DELETE | /api/records/:id  | admin    | Soft delete record           |

**Create/update record body:**
```json
{
  "amount": 1500.00,
  "type": "income",
  "category": "Salary",
  "date": "2024-06-01",
  "notes": "Monthly salary"
}
```

**Filtering query params:**
```
GET /api/records?type=expense&category=Rent&from=2024-01-01&to=2024-06-30&page=1&limit=20
```

---

### Dashboard (Analyst+ only)

| Method | Endpoint                      | Description                        |
|--------|-------------------------------|------------------------------------|
| GET    | /api/dashboard/summary        | Total income, expenses, net balance |
| GET    | /api/dashboard/categories     | Totals grouped by category + type  |
| GET    | /api/dashboard/trends/monthly | Last 12 months income vs expenses  |
| GET    | /api/dashboard/trends/weekly  | Last 8 weeks income vs expenses    |
| GET    | /api/dashboard/recent         | Recent activity (default: 10)      |

**Summary response:**
```json
{
  "total_income": 15000.00,
  "total_expenses": 8200.00,
  "net_balance": 6800.00,
  "total_records": 42
}
```

**Recent activity query param:**
```
GET /api/dashboard/recent?limit=5
```

---

## Error Responses

All errors follow a consistent format:

```json
{ "error": "Description of what went wrong" }
```

Validation errors:
```json
{
  "errors": [
    { "field": "amount", "msg": "Invalid value" }
  ]
}
```

| Status | Meaning                          |
|--------|----------------------------------|
| 200    | Success                          |
| 201    | Created (implicit via 200 here)  |
| 401    | Unauthenticated                  |
| 403    | Forbidden (insufficient role)    |
| 404    | Resource not found               |
| 409    | Conflict (e.g. duplicate email)  |
| 422    | Validation error                 |
| 429    | Rate limit exceeded              |
| 500    | Internal server error            |

---

## Design Decisions & Tradeoffs

- **SQLite** was chosen for simplicity and zero-config setup. Swap `db.js` for a Postgres/MySQL adapter for production.
- **Soft deletes** on records preserve audit history; users are hard-deleted since records retain `created_by` name via JOIN.
- **Role hierarchy** (`viewer < analyst < admin`) is enforced via a single `requireRole(minRole)` middleware, keeping access control DRY.
- **JWT expiry** is set to 8 hours. No refresh token is implemented — add one for production use.
- **Passwords** are hashed with bcrypt (cost factor 10). Never stored or returned in plain text.
- **Rate limiting** is global at 100 req/15min. Tighten the `/auth/login` route specifically for production.
- **Pagination** defaults to 20 records per page, max 100.

---

## Assumptions

- A user cannot delete their own account (prevents accidental lockout).
- Record amounts must be positive; `type` field (`income`/`expense`) determines direction.
- Dashboard endpoints are restricted to `analyst` and above since viewers only need raw record access.
- The `analyst` role can create records but not modify or delete them — this reflects a data-entry analyst pattern.
