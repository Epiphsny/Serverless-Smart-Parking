import "@testing-library/jest-dom";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CreateAccountPage from "../pages/CreateAccountPage";
import { Auth } from "aws-amplify";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("aws-amplify", () => ({
  Auth: {
    signUp: jest.fn(),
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

beforeEach(() => {
  jest.clearAllMocks();
  window.alert = jest.fn();
});

function renderPage() {
  return render(
    <MemoryRouter>
      <CreateAccountPage />
    </MemoryRouter>
  );
}

describe("CreateAccountPage", () => {

  test("renders heading, inputs, and button", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Create Account" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("First Name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Last Name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Email Address")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Password")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Confirm Password")).toBeInTheDocument();
    expect(screen.getByText("Password must include:")).toBeInTheDocument();
    expect(screen.getByText("At least 8 characters")).toBeInTheDocument();
    expect(screen.getByText("At least 1 uppercase letter")).toBeInTheDocument();
    expect(screen.getByText("At least 1 lowercase letter")).toBeInTheDocument();
    expect(screen.getByText("At least 1 number")).toBeInTheDocument();
    expect(screen.getByText("At least 1 special character")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create Account" })).toBeInTheDocument();
  });

  test("navigates to login page on link click", () => {
    renderPage();
    fireEvent.click(screen.getByText("Log in"));
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });

  test("shows error if passwords do not match", async () => {
    renderPage();

    fireEvent.change(screen.getByPlaceholderText("First Name"), { target: { value: "John" } });
    fireEvent.change(screen.getByPlaceholderText("Last Name"), { target: { value: "Doe" } });
    fireEvent.change(screen.getByPlaceholderText("Email Address"), { target: { value: "john@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), {
      target: { value: "Password123!" },
    });
    fireEvent.change(screen.getByPlaceholderText("Confirm Password"), {
      target: { value: "WrongPass123!" },
    });

    const form = screen.getByRole("form", { name: /create account/i });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Passwords do not match.");
    });
  });

  test("successful account creation calls Auth.signUp and navigates", async () => {
    renderPage();
    Auth.signUp.mockResolvedValue({});

    fireEvent.change(screen.getByPlaceholderText("First Name"), { target: { value: "John" } });
    fireEvent.change(screen.getByPlaceholderText("Last Name"), { target: { value: "Doe" } });
    fireEvent.change(screen.getByPlaceholderText("Email Address"), { target: { value: "john@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "Password123!" } });
    fireEvent.change(screen.getByPlaceholderText("Confirm Password"), { target: { value: "Password123!" } });

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => expect(Auth.signUp).toHaveBeenCalledWith({
      username: "john@example.com",
      password: "Password123!",
      attributes: {
        email: "john@example.com",
        given_name: "John",
        family_name: "Doe",
      },
    }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Account Created!"));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/confirm", { state: { email: "john@example.com" } }));
  });

  test("shows error if username already exists", async () => {
    renderPage();
    Auth.signUp.mockRejectedValue({ code: "UsernameExistsException" });

    fireEvent.change(screen.getByPlaceholderText("First Name"), { target: { value: "John" } });
    fireEvent.change(screen.getByPlaceholderText("Last Name"), { target: { value: "Doe" } });
    fireEvent.change(screen.getByPlaceholderText("Email Address"), { target: { value: "john@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "Password123!" } });
    fireEvent.change(screen.getByPlaceholderText("Confirm Password"), { target: { value: "Password123!" } });

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "An account with this email already exists."
      );
    });
  });

  test("shows error if password is invalid", async () => {
    renderPage();

    fireEvent.change(screen.getByPlaceholderText("First Name"), { target: { value: "John" } });
    fireEvent.change(screen.getByPlaceholderText("Last Name"), { target: { value: "Doe" } });
    fireEvent.change(screen.getByPlaceholderText("Email Address"), { target: { value: "john@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "123" } });
    fireEvent.change(screen.getByPlaceholderText("Confirm Password"), { target: { value: "123" } });

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Password does not meet the required format."
      );
    });

    expect(Auth.signUp).not.toHaveBeenCalled();
  });

  test("shows backend password requirement message when sign up rejects invalid password", async () => {
    renderPage();
    Auth.signUp.mockRejectedValue({ code: "InvalidPasswordException" });

    fireEvent.change(screen.getByPlaceholderText("First Name"), { target: { value: "John" } });
    fireEvent.change(screen.getByPlaceholderText("Last Name"), { target: { value: "Doe" } });
    fireEvent.change(screen.getByPlaceholderText("Email Address"), { target: { value: "john@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "Password123!" } });
    fireEvent.change(screen.getByPlaceholderText("Confirm Password"), { target: { value: "Password123!" } });

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Password must include at least 8 characters, uppercase, lowercase, a number, and a special character."
      );
    });
  });

  test("shows generic error message", async () => {
    renderPage();
    Auth.signUp.mockRejectedValue({ message: "Something went wrong" });

    fireEvent.change(screen.getByPlaceholderText("First Name"), { target: { value: "John" } });
    fireEvent.change(screen.getByPlaceholderText("Last Name"), { target: { value: "Doe" } });
    fireEvent.change(screen.getByPlaceholderText("Email Address"), { target: { value: "john@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "Password123!" } });
    fireEvent.change(screen.getByPlaceholderText("Confirm Password"), { target: { value: "Password123!" } });

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    });
  });
});
