# SmartSpend Architecture

## System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Client Layer"]
        UI[React Frontend<br/>Vite + React Router]
    end

    subgraph API["API Layer"]
        Express[Express.js Server]
        AuthMW[JWT Auth Middleware]
        ValidMW[Validation Middleware]
        Routes[REST Route Handlers]
    end

    subgraph Cache["Cache Layer"]
        CM[Cache Manager]
        LRU[LRU Cache]
        HM[HashMap<br/>O(1) Lookup]
        DLL[Doubly Linked List<br/>O(1) Eviction]
        CM --> LRU
        LRU --> HM
        LRU --> DLL
    end

    subgraph Data["Data Layer"]
        MySQL[(MySQL Database)]
    end

    UI -->|HTTP/JSON| Express
    Express --> AuthMW --> ValidMW --> Routes
    Routes --> CM
    CM -->|Cache Hit| Routes
    CM -->|Cache Miss| MySQL
    Routes --> MySQL
```

## Request Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant F as React Frontend
    participant A as Express API
    participant C as LRU Cache
    participant D as MySQL

    U->>F: View Dashboard
    F->>A: GET /analytics/dashboard
    A->>C: getOrFetch(key)
    
    alt Cache Hit
        C-->>A: Cached data (0.05ms)
        A-->>F: { data, source: "cache" }
    else Cache Miss
        C->>D: SELECT queries
        D-->>C: Result set
        C->>C: set(key, data)
        C-->>A: { data, source: "database" }
        A-->>F: { data, source: "database" }
    end
    
    F-->>U: Render dashboard
```

## LRU Cache Internal Structure

```mermaid
flowchart LR
    subgraph HashMap["HashMap (key → node)"]
        K1["dashboard:1:6:2026"] --> N1
        K2["profile:1"] --> N2
        K3["analytics:1:2026"] --> N3
    end

    subgraph DLL["Doubly Linked List (MRU → LRU)"]
        HEAD["HEAD (MRU)"] <--> N1 <--> N2 <--> N3 <--> TAIL["TAIL (LRU)"]
    end

    N1 --- K1
    N2 --- K2
    N3 --- K3
```

### Operations Complexity

| Operation | Time Complexity | Implementation |
|-----------|-----------------|----------------|
| Get | O(1) | HashMap lookup + move to front |
| Set | O(1) | HashMap insert + list add + evict tail |
| Delete | O(1) | HashMap remove + list unlink |
| Evict | O(1) | Remove tail node when over capacity |

## Cache Invalidation Strategy

```mermaid
flowchart TD
    A[User creates/updates/deletes<br/>expense or income] --> B[invalidateUser userId]
    B --> C[Remove all keys matching<br/>user:userId:*]
    C --> D[Next request = cache miss]
    D --> E[Fresh data from MySQL]
    E --> F[Re-populate cache]
```

## Cached Endpoints

| Cache Key Pattern | Data | TTL |
|-------------------|------|-----|
| `user:{id}:profile` | User profile | 5 min |
| `user:{id}:dashboard:{year}:{month}` | Dashboard summary | 5 min |
| `user:{id}:budgets:{year}:{month}` | Budget utilization | 5 min |
| `user:{id}:analytics:categories:{year}:{month}` | Category breakdown | 5 min |
| `user:{id}:analytics:trends:{year}` | Monthly trends | 5 min |

## Security

- Passwords hashed with bcrypt (cost factor 10)
- JWT tokens for stateless authentication
- Role-based access control for admin routes
- Input validation via express-validator
- SQL injection prevention via parameterized queries

## Folder Architecture

```
backend/src/
├── cache/          # Core differentiator
├── config/         # Database connection
├── controllers/    # Business logic
├── middleware/     # Auth, validation, errors
├── routes/         # API routing
├── utils/          # Activity logging
└── validators/     # Request schemas

frontend/src/
├── components/     # Reusable UI
├── context/        # Auth state
├── pages/          # Route views
└── services/       # API client
```
