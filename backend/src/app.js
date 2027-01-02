require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const client = require("prom-client");

const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const healthController = require("./controllers/healthController");

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "100kb" }));
app.use(morgan("combined"));

client.collectDefaultMetrics();

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to the DevOps E-Commerce API",
    version: "1.0.0"
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

app.get("/ready", healthController.readiness);

app.use((req, res) => {
  res.status(404).json({
    message: "Endpoint not found"
  });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;

  res.status(status).json({
    message: status >= 500
      ? "Internal server error"
      : "Invalid request"
  });
});

module.exports = app;
