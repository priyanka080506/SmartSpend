# SmartSpend API Documentation

Base URL: `http://localhost:5000/api`

## Authentication

All protected routes require header: `Authorization: Bearer <token>`

### Register
```
POST /auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

### Login
```
POST /auth/login

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Get Profile (cached)
```
GET /auth/profile
```

---

## Expenses

### List Expenses (with filters)
```
GET /expenses?startDate=2026-01-01&endDate=2026-06-01&categoryId=1&keyword=food&page=1&limit=20
```

### Create Expense
```
POST /expenses

{
  "category_id": 1,
  "amount": 500.00,
  "description": "Lunch",
  "payment_method": "upi",
  "expense_date": "2026-06-01"
}
```

### Get / Update / Delete
```
GET    /expenses/:id
PUT    /expenses/:id
DELETE /expenses/:id
```

---

## Income

```
GET    /income
POST   /income
PUT    /income/:id
DELETE /income/:id
```

**Create body:**
```json
{
  "category_id": 10,
  "amount": 50000,
  "description": "Monthly salary",
  "income_date": "2026-06-01"
}
```

---

## Budgets

```
GET    /budgets?month=6&year=2026
POST   /budgets
PUT    /budgets/:id
DELETE /budgets/:id
```

**Create body:**
```json
{
  "category_id": 1,
  "amount": 5000,
  "month": 6,
  "year": 2026
}
```

---

## Analytics

| Endpoint | Description | Cached |
|----------|-------------|--------|
| `GET /analytics/dashboard` | Dashboard summary | Yes |
| `GET /analytics/categories` | Category-wise breakdown | Yes |
| `GET /analytics/trends` | Monthly income/expense trends | Yes |
| `GET /analytics/income-vs-expense` | Annual comparison | No |
| `GET /analytics/top-categories` | Top spending categories | No |
| `GET /analytics/insights` | Spending patterns | No |

**Query params:** `month`, `year`

---

## Categories

```
GET /categories?type=expense
GET /categories?type=income
```

---

## Cache

```
GET  /cache/metrics       # Hit rate, size, performance
GET  /cache/performance   # Recent request log
POST /cache/invalidate    # Clear user cache
```

---

## Admin (requires admin role)

```
GET /admin/users/stats
GET /admin/system/usage
GET /admin/cache/metrics
GET /admin/cache/compare
```

---

## Response Format

**Success:**
```json
{
  "success": true,
  "data": { },
  "meta": {
    "source": "cache",
    "responseTimeMs": 0.052
  }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Error description",
  "errors": [{ "field": "email", "message": "Valid email required" }]
}
```

## Health Check

```
GET /api/health
```
