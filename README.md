# SQL Injection Vulnerability Demo

This is a demonstration website that shows SQL injection vulnerabilities in action. **DO NOT USE THIS CODE IN PRODUCTION!**

## What is SQL Injection?

SQL injection is a code injection technique where malicious SQL statements are inserted into an application's database query. This can allow attackers to:

- Bypass authentication
- Access sensitive data
- Modify or delete data
- Execute administrative operations

## Files in this Demo

- `index.html` - Frontend login form
- `login.php` - Vulnerable backend PHP script
- `setup_database.sql` - Database schema and sample data
- `secure_login.php` - Example of secure implementation

## Setup Instructions

1. **Install Requirements:**
   ```bash
   # Install PHP and MySQL
   sudo apt-get install php php-mysql mysql-server
   ```

2. **Setup Database:**
   ```bash
   # Start MySQL service
   sudo systemctl start mysql
   
   # Create database and tables
   mysql -u root -p < setup_database.sql
   ```

3. **Start Web Server:**
   ```bash
   # Start PHP built-in server
   php -S localhost:8000
   ```

4. **Access the Demo:**
   Open your browser and go to `http://localhost:8000`

## How to Test SQL Injection

### 1. Normal Login (Should Work)
- Username: `admin`
- Password: `password123`

### 2. SQL Injection Examples

Try these malicious inputs in the username field:

#### Bypass Authentication
```
Username: admin' OR '1'='1' --
Password: anything
```

#### Extract All Users
```
Username: ' UNION SELECT username, password FROM users --
Password: anything
```

#### Get Database Information
```
Username: ' UNION SELECT database(), version() --
Password: anything
```

#### Drop Table (Dangerous!)
```
Username: admin'; DROP TABLE users; --
Password: anything
```

## The Vulnerability

The vulnerable code in `login.php`:

```php
// VULNERABLE - Direct string concatenation
$sql = "SELECT * FROM users WHERE username = '$user' AND password = '$pass'";
```

When a user enters `admin' OR '1'='1' --`, the query becomes:
```sql
SELECT * FROM users WHERE username = 'admin' OR '1'='1' --' AND password = 'anything'
```

The `--` comments out the rest of the query, and `'1'='1'` is always true, so the query returns all users.

## How to Fix SQL Injection

### 1. Use Prepared Statements
```php
$sql = "SELECT * FROM users WHERE username = ? AND password = ?";
$stmt = $pdo->prepare($sql);
$stmt->execute([$user, $pass]);
```

### 2. Input Validation
```php
// Validate input format
if (!preg_match('/^[a-zA-Z0-9_]+$/', $user)) {
    die("Invalid username format");
}
```

### 3. Use Parameterized Queries
```php
$stmt = $pdo->prepare("SELECT * FROM users WHERE username = :username AND password = :password");
$stmt->bindParam(':username', $user);
$stmt->bindParam(':password', $pass);
$stmt->execute();
```

## Security Best Practices

1. **Always use prepared statements** for database queries
2. **Validate and sanitize** all user input
3. **Use least privilege** database accounts
4. **Implement proper error handling** (don't expose database errors to users)
5. **Use HTTPS** for all communications
6. **Regular security audits** and penetration testing

## Legal Notice

This demonstration is for educational purposes only. Using SQL injection attacks on systems you don't own is illegal and unethical. Always get proper authorization before testing security vulnerabilities.