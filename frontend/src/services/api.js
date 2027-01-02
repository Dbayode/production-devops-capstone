import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",
  timeout: 10000,
});

export const getProducts = async () => {
  const response = await api.get("/api/products");
  return response.data;
};

export const getProductById = async (id) => {
  const response = await api.get(`/api/products/${id}`);
  return response.data;
};

export default api;

export const createOrder = async (orderData) => {
  const response = await api.post("/api/orders", orderData);
  return response.data;
};
