const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");

// Test 1: Application endpoint
test("Application should respond successfully", async () => {
  const res = await request(app).get("/");

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.version, "1.0.0");
});

// Test 2: Health check
test("Health endpoint should return healthy", async () => {
  const res = await request(app).get("/health");

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, "healthy");
});

// Test 3: Retrieve all products
test("Should return all products", async () => {
  const res = await request(app).get("/api/products");

  assert.equal(res.statusCode, 200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.length >= 3);
});

// Test 4: Retrieve a single product
test("Should return a specific product", async () => {
  const res = await request(app).get("/api/products/1");

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.name, "Laptop");
});

// Test 5: Handle missing product
test("Should return 404 for missing product", async () => {
  const res = await request(app).get("/api/products/999");

  assert.equal(res.statusCode, 404);
});

// Test 6: Create product
test("Should create a new product", async () => {
  const res = await request(app)
    .post("/api/products")
    .send({
      name: "DevOps Monitor",
      price: 300,
      stock: 15
    });

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.name, "DevOps Monitor");
  assert.ok(res.body.id);
});

// Test 7: Reject invalid product
test("Should reject invalid product details", async () => {
  const res = await request(app)
    .post("/api/products")
    .send({
      name: "",
      price: -100,
      stock: -5
    });

  assert.equal(res.statusCode, 400);
});

// Test 8: Update product
test("Should update an existing product", async () => {
  const res = await request(app)
    .put("/api/products/2")
    .send({
      name: "Updated Wireless Mouse",
      price: 35,
      stock: 40
    });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.price, 35);
});

// Test 9: Delete product
test("Should delete a product", async () => {
  const created = await request(app)
    .post("/api/products")
    .send({
      name: "Temporary Product",
      price: 20,
      stock: 5
    });

  const id = created.body.id;

  const res = await request(app)
    .delete(`/api/products/${id}`);

  assert.equal(res.statusCode, 200);

  const verify = await request(app)
    .get(`/api/products/${id}`);

  assert.equal(verify.statusCode, 404);
});

// Test 10: Prometheus metrics
test("Should expose Prometheus metrics", async () => {
  const res = await request(app).get("/metrics");

  assert.equal(res.statusCode, 200);
  assert.ok(res.text.includes("process_cpu_seconds_total"));
});

// Test 11: Invalid endpoint
test("Should return 404 for unknown routes", async () => {
  const res = await request(app).get("/unknown");

  assert.equal(res.statusCode, 404);
});
