const pool = require("../config/db");

exports.createOrder = async (req, res, next) => {
  const { customer_name, customer_email, items } = req.body || {};

  // Validate customer information
  if (
    typeof customer_name !== "string" ||
    !customer_name.trim() ||
    customer_name.trim().length > 150 ||
    typeof customer_email !== "string" ||
    customer_email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer_email.trim())
  ) {
    return res.status(400).json({
      message: "Invalid customer details"
    });
  }

  // Validate shopping basket
  if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
    return res.status(400).json({
      message: "Invalid shopping basket"
    });
  }

  const productIds = new Set();

  for (const item of items) {
    if (
      !item ||
      !Number.isInteger(item.product_id) ||
      item.product_id <= 0 ||
      item.product_id > 2147483647 ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0 ||
      item.quantity > 10000 ||
      productIds.has(item.product_id)
    ) {
      return res.status(400).json({
        message: "Invalid or duplicate order item"
      });
    }

    productIds.add(item.product_id);
  }

  // Consistent ordering reduces deadlock risk
  const sortedItems = [...items].sort(
    (a, b) => a.product_id - b.product_id
  );

  let client;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    const orderItems = [];
    let totalPennies = 0n;

    for (const item of sortedItems) {

      // Atomically check and reduce available stock
      const result = await client.query(
        `UPDATE products
         SET stock = stock - $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND stock >= $1
         RETURNING id, name, price, stock`,
        [item.quantity, item.product_id]
      );

      if (result.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(409).json({
          message: "Product unavailable or insufficient stock",
          product_id: item.product_id
        });
      }

      const product = result.rows[0];

      const unitPennies = BigInt(
        product.price.replace(".", "")
      );

      totalPennies += unitPennies * BigInt(item.quantity);

      orderItems.push({
        product_id: product.id,
        quantity: item.quantity,
        unit_price: product.price
      });
    }

    // Respect NUMERIC(14,2) database limits
    if (totalPennies > 99999999999999n) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "Order exceeds maximum supported amount"
      });
    }

    const totalAmount =
      `${totalPennies / 100n}.` +
      `${totalPennies % 100n}`.padStart(2, "0");

    // Create the order
    const orderResult = await client.query(
      `INSERT INTO orders
       (customer_name, customer_email, total_amount, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id, total_amount, status, created_at`,
      [customer_name.trim(), customer_email.trim(), totalAmount]
    );

    const order = orderResult.rows[0];

    // Save individual order items
    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items
         (order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [
          order.id,
          item.product_id,
          item.quantity,
          item.unit_price
        ]
      );
    }

    await client.query("COMMIT");

    return res.status(201).json({
      message: "Order placed successfully",
      order,
      items: orderItems
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        client.release(true);
        client = null;
      }
    }

    console.error("Order processing failed:", error.message);

    return next(error);

  } finally {
    if (client) {
      client.release();
    }
  }
};
