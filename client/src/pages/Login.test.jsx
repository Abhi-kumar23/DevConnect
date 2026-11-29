import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

const auth = vi.hoisted(() => ({
  login: vi.fn(),
  loginWithGoogle: vi.fn(),
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => auth,
}));

vi.mock("@react-oauth/google", () => ({
  GoogleLogin: () => null,
}));

import Login from "./Login";

describe("Login", () => {
  beforeEach(() => {
    auth.login.mockReset();
    auth.loginWithGoogle.mockReset();
  });

  it("does not submit when required fields are empty", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(auth.login).not.toHaveBeenCalled();
  });

  it("submits credentials to AuthContext", async () => {
    const user = userEvent.setup();
    auth.login.mockResolvedValue({ success: true });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    await user.type(
      screen.getByPlaceholderText("you@example.com"),
      "user@example.com"
    );
    await user.type(
      screen.getByPlaceholderText("••••••••"),
      "password123"
    );
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(auth.login).toHaveBeenCalledWith("user@example.com", "password123");
  });
});
