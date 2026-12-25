const pool = require("../config/db");

const fields = "id, name, price::float8 AS price, stock";

function validProduct(body) {
  return (
    body &&
    typeof body.name === "string" &&
    body.name.trim().length > 0 &&
    body.name.trim().length <= 150 &&
    Number.isFinite(body.price) &&
    body.price >= 0 &&
    body.price <= 99999999.99 &&
    Number.isInteger(body.stock) &&
    body.stock >= 0 &&
    body.stock <= 2147483647
  );
}

function validId(id) {
  return /^[1-9]\d*$/.test(id) &&
    Number(id) <= 2147483647;
}

// Retrieve all products
exports.getProducts = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT ${fields} FROM products ORDER BY id`
    );

    res.status(200).json(result.rows);
  } catch (error) {
    next(error);
  }
};

// Retrieve a single product
exports.getProductById = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    const result = await pool.query(
      `SELECT ${fields} FROM products WHERE id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// Create a new product
exports.createProduct = async (req, res, next) => {
  try {
    if (!validProduct(req.body)) {
      return res.status(400).json({
        message: "Invalid product details"
      });
    }

    const { name, price, stock } = req.body;

    const result = await pool.query(
      `INSERT INTO products (name, price, stock)
       VALUES ($1, $2, $3)
       RETURNING ${fields}`,
      [name.trim(), price, stock]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// Update an existing product
exports.updateProduct = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    if (!validProduct(req.body)) {
      return res.status(400).json({
        message: "Invalid product details"
      });
    }

    const { name, price, stock } = req.body;

    const result = await pool.query(
      `UPDATE products
       SET name = $1,
           price = $2,
           stock = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING ${fields}`,
      [name.trim(), price, stock, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// Delete a product
exports.deleteProduct = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    const result = await pool.query(
      "DELETE FROM products WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.status(200).json({
      message: "Product deleted successfully"
    });
  } catch (error) {
    next(error);
  }
};
