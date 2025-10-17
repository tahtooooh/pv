<?php
// VULNERABLE PHP CODE - DO NOT USE IN PRODUCTION!
// This demonstrates SQL injection vulnerabilities

// Database configuration
$host = 'localhost';
$dbname = 'vulnerable_db';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    die("Connection failed: " . $e->getMessage());
}

// Get form data
$user = $_POST['username'] ?? '';
$pass = $_POST['password'] ?? '';

// VULNERABLE SQL QUERY - This is the problem!
// The user input is directly concatenated into the SQL query
$sql = "SELECT * FROM users WHERE username = '$user' AND password = '$pass'";

echo "<h3>Executing Query:</h3>";
echo "<code>$sql</code><br><br>";

try {
    $stmt = $pdo->query($sql);
    $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($result) > 0) {
        echo "<div style='color: green; font-weight: bold;'>";
        echo "Login successful!<br>";
        echo "Found " . count($result) . " user(s):<br>";
        echo "<pre>";
        print_r($result);
        echo "</pre>";
        echo "</div>";
    } else {
        echo "<div style='color: red; font-weight: bold;'>";
        echo "Login failed! No matching user found.";
        echo "</div>";
    }
} catch(PDOException $e) {
    echo "<div style='color: red; font-weight: bold;'>";
    echo "Database Error: " . $e->getMessage();
    echo "</div>";
}

// Show the vulnerability explanation
echo "<hr>";
echo "<h3>Why This Is Vulnerable:</h3>";
echo "<ul>";
echo "<li>User input is directly concatenated into SQL query</li>";
echo "<li>No input validation or sanitization</li>";
echo "<li>No prepared statements used</li>";
echo "<li>Attacker can inject arbitrary SQL code</li>";
echo "</ul>";

echo "<h3>How to Fix:</h3>";
echo "<pre>";
echo "// Use prepared statements instead:\n";
echo "\$sql = \"SELECT * FROM users WHERE username = ? AND password = ?\";\n";
echo "\$stmt = \$pdo->prepare(\$sql);\n";
echo "\$stmt->execute([\$user, \$pass]);\n";
echo "</pre>";
?>