const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

if (
  process.env.NODE_ENV !== "test" ||
  process.env.DB_NAME !== "ecommerce_test" ||
  process.env.DB_USER !== "ecommerce_test_user"
) {
  throw new Error("Tests require the dedicated test database");
}

const app = require("../src/app");
const pool = require("../src/config/db");

before(async () => {
  const result = await pool.query(
    "SELECT current_database() AS db, current_user AS username"
  );

  assert.equal(result.rows[0].db, "ecommerce_test");
  assert.equal(result.rows[0].username, "ecommerce_test_user");

  await pool.query(
    "TRUNCATE TABLE order_items, orders, products RESTART IDENTITY"
  );

  await pool.query(`
    INSERT INTO products (name, price, stock)
    VALUES
      ('Laptop', 850, 10),
      ('Wireless Mouse', 25, 50),
      ('Mechanical Keyboard', 75, 20),
      ('Samsung Monitor', 250, 15)
  `);
});

after(async () => {
  await pool.end();
});

test("Application is running", async () => {
  const res = await request(app).get("/");
  assert.equal(res.status, 200);
});

test("Health endpoint returns healthy", async () => {
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "healthy");
});

test("Database readiness returns ready", async () => {
  const res = await request(app).get("/ready");
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "ready");
});

test("Retrieve all products", async () => {
  const res = await request(app).get("/api/products");
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 4);
});

test("Retrieve a single product", async () => {
  const res = await request(app).get("/api/products/1");
  assert.equal(res.status, 200);
  assert.equal(res.body.name, "Laptop");
});

test("Missing product returns 404", async () => {
  const res = await request(app).get("/api/products/999");
  assert.equal(res.status, 404);
});

test("Invalid product ID returns 400", async () => {
  const res = await request(app).get("/api/products/abc");
  assert.equal(res.status, 400);
});

test("Create a product in PostgreSQL", async () => {
  const res = await request(app)
    .post("/api/products")
    .send({
      name: "Test Webcam",
      price: 65,
      stock: 10
    });

  assert.equal(res.status, 201);
  assert.equal(res.body.name, "Test Webcam");

  const result = await pool.query(
    "SELECT name FROM products WHERE id = $1",
    [res.body.id]
  );

  assert.equal(result.rows[0].name, "Test Webcam");
});

test("Reject negative product price", async () => {
  const res = await request(app)
    .post("/api/products")
    .send({
      name: "Invalid Product",
      price: -20,
      stock: 10
    });

  assert.equal(res.status, 400);
});

test("Reject negative stock", async () => {
  const res = await request(app)
    .post("/api/products")
    .send({
      name: "Invalid Stock",
      price: 20,
      stock: -5
    });

  assert.equal(res.status, 400);
});

test("Update an existing product", async () => {
  const res = await request(app)
    .put("/api/products/2")
    .send({
      name: "Updated Mouse",
      price: 35,
      stock: 40
    });

  assert.equal(res.status, 200);
  assert.equal(res.body.price, 35);
});

test("Delete a product", async () => {
  const res = await request(app)
    .delete("/api/products/3");

  assert.equal(res.status, 200);

  const verify = await request(app)
    .get("/api/products/3");

  assert.equal(verify.status, 404);
});

test("Prometheus metrics are available", async () => {
  const res = await request(app).get("/metrics");

  assert.equal(res.status, 200);
  assert.ok(res.text.includes("process_cpu_seconds_total"));
});

test("Unknown endpoint returns 404", async () => {
  const res = await request(app).get("/unknown");
  assert.equal(res.status, 404);
});
