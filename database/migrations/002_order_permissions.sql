BEGIN;

GRANT SELECT, INSERT, UPDATE
ON TABLE orders
TO ecommerce_app;

GRANT SELECT, INSERT
ON TABLE order_items
TO ecommerce_app;

GRANT USAGE, SELECT
ON SEQUENCE orders_id_seq
TO ecommerce_app;

GRANT USAGE, SELECT
ON SEQUENCE order_items_id_seq
TO ecommerce_app;

COMMIT;
