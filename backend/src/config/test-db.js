const pool = require("./db");

async function testDatabase() {
  try {
    const result = await pool.query(`
      SELECT
        current_database() AS database,
        current_user AS username,
        NOW() AS connected_at
    `);

    console.log("Database connected successfully");
    console.table(result.rows);

    const products = await pool.query(`
      SELECT id, name, price, stock
      FROM products
      ORDER BY id
    `);

    console.log("Available products:");
    console.table(products.rows);

  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testDatabase();
