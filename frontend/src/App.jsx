import { useEffect, useState } from "react";
import { getProducts } from "./services/api";
import { ShoppingBag } from "lucide-react";
import "./App.css";

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProducts() {
      try {
        const data = await getProducts();
        setProducts(data);
      } catch (err) {
        console.error(err);
        setError("Unable to load products. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">
          <ShoppingBag size={30} />
          TechMart
        </div>
        <span>Technology Store</span>
      </header>

      <main>
        <section className="hero">
          <p>WELCOME TO TECHMART</p>
          <h1>Technology for everyday life.</h1>
          <span>Explore our collection of computer accessories.</span>
        </section>

        <h2>Available Products ({products.length})</h2>

        {loading && <p>Loading products...</p>}

        {error && <p className="error">{error}</p>}

        {!loading && !error && products.length === 0 && (
          <p>No products available.</p>
        )}

        <div className="product-grid">
          {products.map((product) => (
            <article className="product-card" key={product.id}>
              <div className="product-icon">
                <ShoppingBag size={48} />
              </div>

              <h3>{product.name}</h3>

              <p className="price">
                £{Number(product.price).toFixed(2)}
              </p>

              <p className="stock">
                {product.stock > 0
                  ? `${product.stock} in stock`
                  : "Out of stock"}
              </p>
            </article>
          ))}
        </div>
      </main>

      <footer>
        © 2026 TechMart | DevOps Capstone Project
      </footer>
    </div>
  );
}

export default App;
