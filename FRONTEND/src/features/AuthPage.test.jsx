import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuthPage from "./AuthPage";
import { api } from "../api/client";
vi.mock("../api/client", () => ({
  api: { post: vi.fn() },
  errorMessage: (error) => error.response?.data?.error || error.message,
}));
beforeEach(() => vi.clearAllMocks());
describe("reference authentication flows", () => {
  it("renders the split-screen reference content with empty credential fields", () => {
    render(<AuthPage onLogin={vi.fn()} />);
    expect(
      screen.getByRole("heading", {
        name: "Calm, daily clarity for your glucose log.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toHaveValue("");
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "type",
      "password",
    );
    expect(screen.getByText("Four daily slots")).toBeInTheDocument();
    expect(screen.getByText("Sample readings")).toBeInTheDocument();
    for (const value of [98, 136, 124, 118])
      expect(
        screen.getByText(String(value), { exact: false }),
      ).toBeInTheDocument();
  });
  it("toggles password visibility with an accessible button", async () => {
    render(<AuthPage onLogin={vi.fn()} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Show password" }),
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
    await userEvent.click(
      screen.getByRole("button", { name: "Hide password" }),
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "type",
      "password",
    );
  });
  it("validates required input before calling the API", async () => {
    render(<AuthPage onLogin={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please complete all required fields.",
    );
    expect(api.post).not.toHaveBeenCalled();
  });
  it("displays server rate-limit errors", async () => {
    api.post.mockRejectedValue({
      response: {
        status: 429,
        headers: { "retry-after": "90" },
        data: {
          error: "Too many authentication attempts. Please try again later.",
        },
      },
    });
    render(<AuthPage onLogin={vi.fn()} />);
    await userEvent.type(
      screen.getByLabelText("Email address"),
      "test@example.com",
    );
    await userEvent.type(screen.getByLabelText("Password"), "example-password");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many authentication attempts.",
    );
    expect(screen.getByRole("timer")).toHaveTextContent("Try again in 1:30");
    expect(
      screen.getByRole("button", { name: "Try again in 1:30" }),
    ).toBeDisabled();
    await userEvent.click(screen.getByRole("tab", { name: "Sign up" }));
    expect(
      screen.getByRole("button", { name: "Try again in 1:30" }),
    ).toBeDisabled();
  });
  it("returns directly to login after registration without auto-login", async () => {
    const onLogin = vi.fn();
    api.post.mockResolvedValue({ data: { token: "test-only" } });
    render(<AuthPage onLogin={onLogin} />);
    await userEvent.click(screen.getByRole("tab", { name: "Sign up" }));
    await userEvent.type(screen.getByLabelText("Full name"), "Test User");
    await userEvent.type(
      screen.getByLabelText("Email address"),
      "test@example.com",
    );
    await userEvent.type(screen.getByLabelText("Password"), "example-password");
    await userEvent.click(
      screen.getByRole("button", { name: "Create account" }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Account created successfully. Please log in.",
    );
    expect(onLogin).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Continue to sign in" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Welcome back" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveValue("");
    expect(screen.getByLabelText("Email address")).toHaveValue(
      "test@example.com",
    );
  });
});
