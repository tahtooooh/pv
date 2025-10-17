#!/bin/bash

# SQL Injection Demo Setup Script
echo "🔓 SQL Injection Vulnerability Demo Setup"
echo "=========================================="

# Check if PHP is installed
if ! command -v php &> /dev/null; then
    echo "❌ PHP is not installed. Please install PHP first:"
    echo "   sudo apt-get install php php-mysql"
    exit 1
fi

# Check if MySQL is installed
if ! command -v mysql &> /dev/null; then
    echo "❌ MySQL is not installed. Please install MySQL first:"
    echo "   sudo apt-get install mysql-server"
    exit 1
fi

echo "✅ PHP and MySQL are installed"

# Setup database
echo "📊 Setting up database..."
if mysql -u root -p < setup_database.sql 2>/dev/null; then
    echo "✅ Database setup completed"
else
    echo "⚠️  Database setup failed. You may need to run manually:"
    echo "   mysql -u root -p < setup_database.sql"
fi

# Start PHP server
echo "🚀 Starting PHP development server..."
echo "📱 Open your browser and go to: http://localhost:8000"
echo "🛑 Press Ctrl+C to stop the server"
echo ""

php -S localhost:8000