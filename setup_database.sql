-- Database setup for SQL injection demonstration
-- Run this script to create the vulnerable database

CREATE DATABASE IF NOT EXISTS vulnerable_db;
USE vulnerable_db;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data
INSERT INTO users (username, password, email) VALUES
('admin', 'password123', 'admin@example.com'),
('john', 'mypassword', 'john@example.com'),
('jane', 'secret456', 'jane@example.com'),
('test', 'testpass', 'test@example.com');

-- Show the data
SELECT * FROM users;