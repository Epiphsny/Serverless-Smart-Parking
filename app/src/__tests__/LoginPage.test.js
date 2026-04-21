import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import LoginPage from "../pages/LoginPage";
import { Auth } from "aws-amplify";

jest.mock("aws-amplify", () => ({
  Auth: { signIn: jest.fn(), currentSession: jest.fn() },
  Amplify: { configure: jest.fn() },
}));

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterAll(() => {
  console.error.mockRestore();
  console.warn.mockRestore();
});

describe("LoginPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  function renderPage() {
    return render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );
  }

  test("renders heading, inputs, and button", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Log In" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Email")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log In" })).toBeInTheDocument();
  });

  test("navigates to create account page on link click", () => {
    renderPage();
    const createLink = screen.getByText("Create one");
    fireEvent.click(createLink);
  });

  test("navigates to forgot password page on link click", () => {
    renderPage();
    fireEvent.click(screen.getByText("Forgot password?"));
    expect(mockNavigate).toHaveBeenCalledWith("/forgot-password", { state: { email: "" } });
  });

  test("successful login stores JWT and shows alert", async () => {
    renderPage();
    const fakeToken = "fake-jwt-token";
    
    Auth.signIn.mockResolvedValue({});
    Auth.currentSession.mockResolvedValue({ getIdToken: () => ({ getJwtToken: () => fakeToken }) });
    window.alert = jest.fn();

    fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "test@email.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));

    await waitFor(() => expect(Auth.signIn).toHaveBeenCalledWith("test@email.com", "password123"));
    await waitFor(() => expect(localStorage.getItem("jwt")).toBe(fakeToken));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/home"));
  });

  test("incorrect password shows error", async () => {
    renderPage();
    Auth.signIn.mockRejectedValue({ code: "NotAuthorizedException" });
    window.alert = jest.fn();

    fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "test@email.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "wrong" } });
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith("Incorrect email or password.");
    });
  });

  test("user not found shows error", async () => {
    renderPage();
    Auth.signIn.mockRejectedValue({ code: "UserNotFoundException" });
    window.alert = jest.fn();

    fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "test@email.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith("User does not exist.");
    });
  });

  test("user not confirmed shows error", async () => {
    renderPage();
    Auth.signIn.mockRejectedValue({ code: "UserNotConfirmedException" });
    window.alert = jest.fn();

    fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "test@email.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith("Account not confirmed. Check your email.");
    });
  });

  test("generic error shows message", async () => {
    renderPage();
    Auth.signIn.mockRejectedValue({ message: "Something went wrong" });
    window.alert = jest.fn();

    fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "test@email.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith("Something went wrong");
    });
  });
});
