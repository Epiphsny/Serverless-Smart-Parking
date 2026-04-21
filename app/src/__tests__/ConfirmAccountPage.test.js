import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { Auth } from "aws-amplify";
import ConfirmAccountPage from "../pages/ConfirmAccountPage";

jest.mock("aws-amplify", () => ({
  Auth: {
    confirmSignUp: jest.fn(),
  },
}));

beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterAll(() => {
  console.error.mockRestore();
  console.warn.mockRestore();
});

describe("ConfirmAccountPage", () => {
  const testEmail = "test@email.com";

  function renderPage(initialState = { email: testEmail }) {
    return render(
      <MemoryRouter initialEntries={[{ pathname: "/confirm", state: initialState }]}>
        <Routes>
          <Route path="/confirm" element={<ConfirmAccountPage />} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    window.alert = jest.fn();
  });

  test("renders heading, email, input, and button", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: /confirm your account/i })).toBeInTheDocument();
    expect(screen.getByText(testEmail)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/verification code/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /confirm account/i })).toBeInTheDocument();
  });

  test("successful confirmation calls Auth.confirmSignUp and navigates", async () => {
    Auth.confirmSignUp.mockResolvedValue({});
    renderPage();

    fireEvent.change(screen.getByPlaceholderText(/verification code/i), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: /confirm account/i }));

    await waitFor(() => expect(Auth.confirmSignUp).toHaveBeenCalledWith(testEmail, "123456"));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Account confirmed!"));
    expect(await screen.findByText("Login Page")).toBeInTheDocument();
  });

  test("confirmation error shows error message", async () => {
    Auth.confirmSignUp.mockRejectedValue({ message: "Invalid code" });
    renderPage();

    fireEvent.change(screen.getByPlaceholderText(/verification code/i), { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: /confirm account/i }));

    await waitFor(() => {
      expect(screen.getByText("Invalid code")).toBeInTheDocument();
    });
  });

  test("shows nothing if no email provided in state", () => {
    renderPage({ email: undefined });
    expect(screen.getByText(/enter the verification code sent to:/i)).toBeInTheDocument();
    expect(screen.queryByText(testEmail)).not.toBeInTheDocument();
  });
});