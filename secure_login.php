<?php
// SECURE PHP CODE - This is how you should implement login
// This demonstrates proper protection against SQL injection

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

// Input validation
if (empty($user) || empty($pass)) {
    die("Username and password are required");
}

// Validate username format (alphanumeric and underscore only)
if (!preg_match('/^[a-zA-Z0-9_]+$/', $user)) {
    die("Invalid username format");
}

// SECURE SQL QUERY using prepared statements
$sql = "SELECT * FROM users WHERE username = ? AND password = ?";

echo "<h3>Executing Secure Query:</h3>";
echo "<code>SELECT * FROM users WHERE username = ? AND password = ?</code><br>";
echo "<strong>Parameters:</strong> username='$user', password='[HIDDEN]'<br><br>";

try {
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$user, $pass]);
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

// Show the security features
echo "<hr>";
echo "<h3>Security Features Used:</h3>";
echo "<ul>";
echo "<li>✅ Prepared statements prevent SQL injection</li>";
echo "<li>✅ Input validation on username format</li>";
echo "<li>✅ Parameterized queries separate code from data</li>";
echo "<li>✅ Proper error handling</li>";
echo "<li>✅ Input sanitization</li>";
echo "</ul>";

echo "<h3>Additional Security Recommendations:</h3>";
echo "<ul>";
echo "<li>🔐 Hash passwords with bcrypt or Argon2</li>";
echo "<li>🔐 Implement rate limiting</li>";
echo "<li>🔐 Use HTTPS for all communications</li>";
echo "<li>🔐 Implement proper session management</li>";
echo "<li>🔐 Add two-factor authentication</li>";
echo "<li>🔐 Regular security audits</li>";
echo "</ul>";
?>