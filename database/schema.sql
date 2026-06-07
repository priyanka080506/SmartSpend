-- SmartSpend Database Schema
-- MySQL 8.0+

CREATE DATABASE IF NOT EXISTS smartspend CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smartspend;

-- Users
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role)
);

-- Categories (shared for expenses and income)
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ENUM('expense', 'income') NOT NULL,
    icon VARCHAR(50) DEFAULT 'default',
    color VARCHAR(20) DEFAULT '#4F46E5',
    user_id INT NULL,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_categories_type (type),
    INDEX idx_categories_user (user_id)
);

-- Expenses
CREATE TABLE expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    description VARCHAR(500),
    payment_method ENUM('cash', 'card', 'upi', 'bank_transfer', 'other') DEFAULT 'cash',
    expense_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
    INDEX idx_expenses_user (user_id),
    INDEX idx_expenses_date (expense_date),
    INDEX idx_expenses_category (category_id),
    INDEX idx_expenses_user_date (user_id, expense_date)
);

-- Income
CREATE TABLE income (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    description VARCHAR(500),
    income_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
    INDEX idx_income_user (user_id),
    INDEX idx_income_date (income_date),
    INDEX idx_income_user_date (user_id, income_date)
);

-- Budgets
CREATE TABLE budgets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    month TINYINT NOT NULL CHECK (month BETWEEN 1 AND 12),
    year INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    UNIQUE KEY uk_budget_user_cat_month (user_id, category_id, month, year),
    INDEX idx_budgets_user (user_id),
    INDEX idx_budgets_period (user_id, month, year)
);

-- Cache performance logs
CREATE TABLE cache_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cache_key VARCHAR(255) NOT NULL,
    operation ENUM('hit', 'miss', 'set', 'evict', 'delete') NOT NULL,
    response_time_ms DECIMAL(10, 3),
    user_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cache_logs_operation (operation),
    INDEX idx_cache_logs_created (created_at)
);

-- Activity logs
CREATE TABLE activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INT,
    metadata JSON,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_activity_user (user_id),
    INDEX idx_activity_created (created_at)
);

-- Seed default categories
INSERT INTO categories (name, type, icon, color, is_system) VALUES
('Food & Dining', 'expense', 'utensils', '#EF4444', TRUE),
('Transport', 'expense', 'car', '#F59E0B', TRUE),
('Shopping', 'expense', 'shopping-bag', '#8B5CF6', TRUE),
('Entertainment', 'expense', 'film', '#EC4899', TRUE),
('Bills & Utilities', 'expense', 'file-text', '#06B6D4', TRUE),
('Healthcare', 'expense', 'heart', '#10B981', TRUE),
('Education', 'expense', 'book', '#3B82F6', TRUE),
('Travel', 'expense', 'plane', '#6366F1', TRUE),
('Other', 'expense', 'more-horizontal', '#64748B', TRUE),
('Salary', 'income', 'briefcase', '#22C55E', TRUE),
('Freelance', 'income', 'laptop', '#14B8A6', TRUE),
('Investments', 'income', 'trending-up', '#4F46E5', TRUE),
('Business', 'income', 'building', '#0EA5E9', TRUE),
('Other Income', 'income', 'plus-circle', '#64748B', TRUE);

-- Run `npm run seed` in backend/ to create admin user with bcrypt hash
