import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { Auth } from "aws-amplify";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";

jest.mock("aws-amplify", () => ({
  Auth: {
    forgotPassword: jest.fn(),
    forgotPasswordSubmit: jest.fn(),
  },
}));

describe("ForgotPasswordPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.alert = jest.fn();
  });

  function renderPage(initialState = {}) {
    return render(
      <MemoryRouter initialEntries={[{ pathname: "/forgot-password", state: initialState }]}>
        <Routes>
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );
  }

  test("renders request-code form", () => {
    renderPage();

    expect(screen.getByRole("heading", { name: /reset your password/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Email")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send reset code/i })).toBeInTheDocument();
  });

  test("prefills email from route state", () => {
    renderPage({ email: "test@email.com" });

    expect(screen.getByDisplayValue("test@email.com")).toBeInTheDocument();
  });

  test("submits forgot password request and shows reset form", async () => {
    Auth.forgotPassword.mockResolvedValue({});
    renderPage();

    fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "test@email.com" } });
    fireEvent.click(screen.getByRole("button", { name: /send reset code/i }));

    await waitFor(() => expect(Auth.forgotPassword).toHaveBeenCalledWith("test@email.com"));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Password reset code sent. Check your email."));
    expect(screen.getByPlaceholderText("Verification Code")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("New Password")).toBeInTheDocument();
  });

  test("shows user not found error when requesting reset", async () => {
    Auth.forgotPassword.mockRejectedValue({ code: "UserNotFoundException" });
    renderPage();

    fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "missing@email.com" } });
    fireEvent.click(screen.getByRole("button", { name: /send reset code/i }));

    await waitFor(() => {
      expect(screen.getByText("User does not exist.")).toBeInTheDocument();
    });
  });

  test("submits new password and navigates to login", async () => {
    Auth.forgotPassword.mockResolvedValue({});
    Auth.forgotPasswordSubmit.mockResolvedValue({});
    renderPage({ email: "test@email.com" });

    fireEvent.click(screen.getByRole("button", { name: /send reset code/i }));

    await screen.findByPlaceholderText("Verification Code");

    fireEvent.change(screen.getByPlaceholderText("Verification Code"), { target: { value: "123456" } });
    fireEvent.change(screen.getByPlaceholderText("New Password"), { target: { value: "NewPassword123!" } });
    fireEvent.click(screen.getByRole("button", { name: /reset password/i }));

    await waitFor(() => {
      expect(Auth.forgotPasswordSubmit).toHaveBeenCalledWith(
        "test@email.com",
        "123456",
        "NewPassword123!"
      );
    });
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Password reset successfully!"));
    expect(await screen.findByText("Login Page")).toBeInTheDocument();
  });

  test("shows code mismatch error during reset", async () => {
    Auth.forgotPassword.mockResolvedValue({});
    Auth.forgotPasswordSubmit.mockRejectedValue({ code: "CodeMismatchException" });
    renderPage({ email: "test@email.com" });

    fireEvent.click(screen.getByRole("button", { name: /send reset code/i }));

    await screen.findByPlaceholderText("Verification Code");

    fireEvent.change(screen.getByPlaceholderText("Verification Code"), { target: { value: "000000" } });
    fireEvent.change(screen.getByPlaceholderText("New Password"), { target: { value: "NewPassword123!" } });
    fireEvent.click(screen.getByRole("button", { name: /reset password/i }));

    await waitFor(() => {
      expect(screen.getByText("Invalid verification code.")).toBeInTheDocument();
    });
  });
});
