const pool = require("../config/db");

exports.readiness = async (req, res) => {
  try {
    await pool.query({
      text: "SELECT 1 FROM products LIMIT 1",
      query_timeout: 3000
    });

    res.status(200).json({
      status: "ready",
      database: "connected",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("Readiness check failed:", error.message);

    res.status(503).json({
      status: "not ready",
      database: "unavailable",
      timestamp: new Date().toISOString()
    });
  }
};
