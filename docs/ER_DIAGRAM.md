# SmartSpend ER Diagram

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ EXPENSES : has
    USERS ||--o{ INCOME : has
    USERS ||--o{ BUDGETS : has
    USERS ||--o{ CATEGORIES : creates
    USERS ||--o{ ACTIVITY_LOGS : generates
    USERS ||--o{ CACHE_LOGS : triggers

    CATEGORIES ||--o{ EXPENSES : categorizes
    CATEGORIES ||--o{ INCOME : categorizes
    CATEGORIES ||--o{ BUDGETS : limits

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        enum role
        timestamp created_at
    }

    CATEGORIES {
        int id PK
        string name
        enum type
        string icon
        string color
        int user_id FK
        boolean is_system
    }

    EXPENSES {
        int id PK
        int user_id FK
        int category_id FK
        decimal amount
        string description
        enum payment_method
        date expense_date
    }

    INCOME {
        int id PK
        int user_id FK
        int category_id FK
        decimal amount
        string description
        date income_date
    }

    BUDGETS {
        int id PK
        int user_id FK
        int category_id FK
        decimal amount
        tinyint month
        int year
    }

    CACHE_LOGS {
        int id PK
        string cache_key
        enum operation
        decimal response_time_ms
        int user_id FK
    }

    ACTIVITY_LOGS {
        int id PK
        int user_id FK
        string action
        string entity_type
        int entity_id
        json metadata
    }
```

## Relationships

| Parent | Child | Cardinality | On Delete |
|--------|-------|-------------|-----------|
| users | expenses | 1:N | CASCADE |
| users | income | 1:N | CASCADE |
| users | budgets | 1:N | CASCADE |
| categories | expenses | 1:N | RESTRICT |
| categories | income | 1:N | RESTRICT |
| categories | budgets | 1:N | SET NULL |
| users | categories | 1:N | CASCADE (custom only) |

## Indexes

- `users.email` – unique lookup for auth
- `expenses(user_id, expense_date)` – dashboard & analytics queries
- `budgets(user_id, month, year)` – budget retrieval
- `cache_logs(operation, created_at)` – performance monitoring
