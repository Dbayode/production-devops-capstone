import { useState } from "react";
import { createOrder } from "../services/api";

export default function Checkout({ lines, onSuccess }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading || uncertain) return;

    if (!name.trim() || !email.trim()) {
      setError("Please enter your name and email.");
      return;
    }

    const orderData = {
      customer_name: name.trim(),
      customer_email: email.trim(),
      items: lines.map(product => ({
        product_id: product.id,
        quantity: product.qty
      }))
    };

    setLoading(true);
    setError("");

    try {
      const result = await createOrder(orderData);
      onSuccess(result.order);
    } catch (err) {
      const status = err.response?.status;

      if (status === 409) {
        setError("Insufficient stock. Refresh and review your basket.");
      } else if (status === 400) {
        setError("Please check your customer and basket details.");
      } else {
        setUncertain(true);
        setError(
          "We could not confirm your order. Check the database before trying again."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="checkout-form" onSubmit={handleSubmit}>
      <h3>Checkout</h3>

      <label htmlFor="customer-name">Full name</label>

      <input
        id="customer-name"
        type="text"
        placeholder="Enter your full name"
        value={name}
        maxLength={150}
        onChange={e => setName(e.target.value)}
        required
      />

      <label htmlFor="customer-email">Email address</label>

      <input
        id="customer-email"
        type="email"
        placeholder="Enter your email address"
        value={email}
        maxLength={254}
        onChange={e => setEmail(e.target.value)}
        required
      />

      <p className="checkout-note">
        Demo checkout. No payment will be taken.
      </p>

      {error && (
        <p className="checkout-error" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || uncertain || lines.length === 0}
      >
        {loading ? "Processing order..." : "Place order"}
      </button>
    </form>
  );
}
