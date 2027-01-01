import { describe, test, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Store from "../Store";
import { getProducts } from "../services/api";

vi.mock("../services/api", () => ({
  getProducts: vi.fn(),
}));

const products = [
  { id: 1, name: "Laptop", price: 850, stock: 10 },
  { id: 2, name: "Wireless Mouse", price: 25, stock: 50 },
  { id: 3, name: "Mechanical Keyboard", price: 75, stock: 20 },
  { id: 4, name: "Samsung Monitor", price: 250, stock: 15 },
  { id: 5, name: "Dell Docking Station", price: 120, stock: 8 },
];

beforeEach(() => {
  getProducts.mockReset();
  getProducts.mockResolvedValue(products);
});

async function renderStore() {
  const user = userEvent.setup();

  render(<Store />);

  await screen.findByText("Laptop");

  return user;
}

describe("TechMart Frontend", () => {

  test("Displays the store name", async () => {
    await renderStore();

    expect(screen.getByText("TechMart")).toBeInTheDocument();
  });

  test("Displays all five products", async () => {
    await renderStore();

    expect(screen.getAllByRole("article")).toHaveLength(5);
  });

  test("Displays correct product price", async () => {
    await renderStore();

    expect(screen.getByText("£850.00")).toBeInTheDocument();
  });

  test("Displays available stock", async () => {
    await renderStore();

    expect(screen.getByText("10 in stock")).toBeInTheDocument();
  });

  test("Search filters products", async () => {
    const user = await renderStore();

    await user.type(
      screen.getByRole("searchbox"),
      "Laptop"
    );

    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.queryByText("Wireless Mouse")).toBeNull();
  });

  test("Maximum price filters products", async () => {
    const user = await renderStore();

    await user.type(
      screen.getByRole("spinbutton"),
      "100"
    );

    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  test("Reset restores all products", async () => {
    const user = await renderStore();

    await user.type(screen.getByRole("searchbox"), "Laptop");

    await user.click(
      screen.getByRole("button", { name: "Clear filters" })
    );

    expect(screen.getAllByRole("article")).toHaveLength(5);
  });

  test("Adds a product to the basket", async () => {
    const user = await renderStore();

    await user.click(
      screen.getByRole("button", { name: "Add Laptop" })
    );

    expect(
      screen.getByRole("button", {
        name: "Open basket, 1 items",
      })
    ).toBeInTheDocument();
  });

  test("Calculates basket subtotal correctly", async () => {
    const user = await renderStore();

    await user.click(
      screen.getByRole("button", { name: "Add Laptop" })
    );

    await user.click(
      screen.getByRole("button", { name: "Add Wireless Mouse" })
    );

    await user.click(
      screen.getByRole("button", { name: /Open basket/i })
    );

    expect(
      screen.getByText(/Subtotal\s+£875\.00/)
    ).toBeInTheDocument();
  });

  test("Removes a product from the basket", async () => {
    const user = await renderStore();

    await user.click(
      screen.getByRole("button", { name: "Add Laptop" })
    );

    await user.click(
      screen.getByRole("button", { name: /Open basket/i })
    );

    await user.click(
      screen.getByRole("button", { name: "Remove Laptop" })
    );

    expect(
      screen.getByText("Your basket is empty.")
    ).toBeInTheDocument();
  });

  test("Prevents purchase of unavailable products", async () => {
    getProducts.mockResolvedValue([
      { id: 1, name: "Laptop", price: 850, stock: 0 },
    ]);

    await renderStore();

    expect(
      screen.getByRole("button", { name: "Add Laptop" })
    ).toBeDisabled();
  });

  test("Displays an error when the API fails", async () => {
    getProducts.mockRejectedValue(new Error("API unavailable"));

    render(<Store />);

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Could not load the catalogue");
  });

});
