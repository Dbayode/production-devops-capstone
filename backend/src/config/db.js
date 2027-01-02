const path = require("node:path");
const { Pool } = require("pg");

const isTest = process.env.NODE_ENV === "test";

require("dotenv").config({
  path: path.resolve(
    __dirname,
    isTest ? "../../.env.test" : "../../.env"
  ),
  quiet: true
});

if (
  isTest &&
  (
    process.env.DB_NAME !== "ecommerce_test" ||
    process.env.DB_USER !== "ecommerce_test_user"
  )
) {
  throw new Error("Unsafe test database configuration");
}

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: isTest ? 2 : 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

pool.on("error", (error) => {
  console.error("Database pool error:", error.message);
});

module.exports = pool;
