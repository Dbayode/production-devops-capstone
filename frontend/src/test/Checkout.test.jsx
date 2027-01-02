import {
  describe, test, expect, vi, beforeEach
} from "vitest";

import {
  render, screen, waitFor
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import Checkout from "../components/Checkout";
import { createOrder } from "../services/api";

vi.mock("../services/api", () => ({
  createOrder: vi.fn()
}));

const basket = [
  { id: 1, name: "Laptop", price: 850, qty: 1 },
  { id: 2, name: "Wireless Mouse", price: 25, qty: 2 }
];

const successfulOrder = {
  order: {
    id: "100",
    total_amount: "900.00",
    status: "pending"
  }
};

let onSuccess;

beforeEach(() => {
  createOrder.mockReset();
  createOrder.mockResolvedValue(successfulOrder);
  onSuccess = vi.fn();
});

function setup(lines = basket) {
  const user = userEvent.setup();

  render(
    <Checkout lines={lines} onSuccess={onSuccess} />
  );

  return user;
}

async function enterDetails(user) {
  await user.type(
    screen.getByLabelText("Full name"),
    "Daniel Test"
  );

  await user.type(
    screen.getByLabelText("Email address"),
    "daniel@example.com"
  );
}

describe("TechMart Checkout", () => {

  test("Displays checkout form", () => {
    setup();

    expect(
      screen.getByLabelText("Full name")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Email address")
    ).toBeInTheDocument();
  });

  test("Rejects empty customer details", async () => {
    const user = setup();

    await user.click(
      screen.getByRole("button", { name: "Place order" })
    );

    expect(createOrder).not.toHaveBeenCalled();
  });

  test("Prevents checkout with empty basket", () => {
    setup([]);

    expect(
      screen.getByRole("button", { name: "Place order" })
    ).toBeDisabled();
  });

  test("Submits correct order information", async () => {
    const user = setup();

    await enterDetails(user);

    await user.click(
      screen.getByRole("button", { name: "Place order" })
    );

    await waitFor(() => {
      expect(createOrder).toHaveBeenCalledWith({
        customer_name: "Daniel Test",
        customer_email: "daniel@example.com",
        items: [
          { product_id: 1, quantity: 1 },
          { product_id: 2, quantity: 2 }
        ]
      });
    });
  });

  test("Confirms successful order", async () => {
    const user = setup();

    await enterDetails(user);

    await user.click(
      screen.getByRole("button", { name: "Place order" })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(
        successfulOrder.order
      );
    });
  });

  test("Handles insufficient stock", async () => {
    createOrder.mockRejectedValueOnce({
      response: { status: 409 }
    });

    const user = setup();

    await enterDetails(user);

    await user.click(
      screen.getByRole("button", { name: "Place order" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Insufficient stock");

    expect(onSuccess).not.toHaveBeenCalled();
  });

  test("Handles network failure safely", async () => {
    createOrder.mockRejectedValueOnce(
      new Error("Network failure")
    );

    const user = setup();

    await enterDetails(user);

    await user.click(
      screen.getByRole("button", { name: "Place order" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("We could not confirm your order");

    expect(
      screen.getByRole("button", { name: "Place order" })
    ).toBeDisabled();

    expect(onSuccess).not.toHaveBeenCalled();
  });
});
