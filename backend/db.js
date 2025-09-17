const mysql = require("mysql2");
require("dotenv").config();

// Create the connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  timezone: '+05:30',
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Get a promise wrapper
const promisePool = pool.promise();

// Test the connection
pool.getConnection((err, connection) => {
  if (err) {
    console.error("Database Connection Failed: " + err.message);
  } else {
    console.log("MySQL Connected...");
    connection.release();
  }
});

// Export both versions in a backward-compatible way
module.exports = {
  db: pool, // maintains compatibility with existing routes
  pool: promisePool, // for async/await transactions
  getConnection: () => promisePool.getConnection() // fixed: returns a promise
};