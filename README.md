# SmartSpend – Intelligent Expense Analytics System

A production-style full-stack personal finance platform with expense tracking, analytics, and a **custom LRU Cache** built from scratch using HashMap + Doubly Linked List.

![Tech Stack](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat&logo=node.js)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?style=flat&logo=mysql)

## Architecture

```
Frontend (React) → REST APIs → Express Backend → LRU Cache Layer → MySQL Database
```

## Features

- **Authentication** – Registration, login, JWT, bcrypt password hashing
- **Expense Management** – CRUD, categories, payment methods, search & filters
- **Income Management** – Track income sources and history
- **Budget Planning** – Monthly/category budgets with utilization tracking & over-budget alerts
- **Analytics** – Category breakdown, monthly trends, income vs expense, spending insights
- **LRU Cache** – Custom O(1) cache for dashboard, analytics, and profile data
- **Performance Monitoring** – Cache hits/misses, response time comparison
- **Admin Panel** – User stats, system usage, cache metrics

## Project Structure

```
SmartSpend/
├── backend/                 # Node.js + Express API
│   └── src/
│       ├── cache/           # LRU Cache (HashMap + DLL)
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       └── scripts/
├── frontend/                # React + Vite
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
├── database/
│   └── schema.sql
└── docs/
    ├── API.md
    ├── ER_DIAGRAM.md
    └── ARCHITECTURE.md
```

## Prerequisites

- Node.js 18+
- MySQL 8.0+
- npm or yarn

## Setup

### 1. Database

```bash
mysql -u root -p < database/schema.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your MySQL credentials and JWT_SECRET

npm install
npm run seed    # Creates admin user
npm run dev     # http://localhost:5000
```

**Default Admin:** `admin@smartspend.com` / `Admin@123`

### 3. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev     # http://localhost:3000
```

### 4. Test LRU Cache

```bash
cd backend
node src/cache/LRUCache.test.js
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | MySQL host | localhost |
| `DB_USER` | MySQL user | root |
| `DB_PASSWORD` | MySQL password | — |
| `DB_NAME` | Database name | smartspend |
| `JWT_SECRET` | JWT signing key | — |
| `CACHE_MAX_SIZE` | LRU cache capacity | 100 |
| `CACHE_TTL_MS` | Cache TTL (ms) | 300000 |

## API Documentation

See [docs/API.md](docs/API.md) for complete REST API reference.

## Diagrams

- [ER Diagram](docs/ER_DIAGRAM.md)
- [Architecture Diagram](docs/ARCHITECTURE.md)

## Resume Highlights

- Developed optimization-driven backend expense analytics system
- Implemented custom LRU Cache using HashMap and Doubly Linked List (O(1) operations)
- Designed normalized relational database schema
- Built scalable REST APIs with JWT authentication
- Reduced redundant database queries through intelligent cache eviction strategy

## License

MIT
