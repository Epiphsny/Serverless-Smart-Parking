import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SettingsPage from "../pages/SettingsPage";
import { Auth } from "aws-amplify";

jest.mock("aws-amplify", () => ({
  Amplify: {
    configure: jest.fn()
  },
  Auth: {
    currentAuthenticatedUser: jest.fn(),
    changePassword: jest.fn()
  }
}));

function renderComponent() {
  return render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>
  );
}

beforeAll(() => {
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterAll(() => {
  console.warn.mockRestore();
});

describe("SettingsPage", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders password fields", () => {
    renderComponent();

    expect(screen.getByLabelText(/current password/i)).toBeInTheDocument();
    expect(screen.getByLabelText("New Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm New Password")).toBeInTheDocument();
  });

  test("shows error when fields empty", async () => {
    renderComponent();

    fireEvent.click(screen.getByRole("button", { name: /change password/i }));

    expect(
      await screen.findByText(/please fill out all password fields/i)
    ).toBeInTheDocument();
  });

  test("shows error for short password", async () => {
    renderComponent();

    fireEvent.change(screen.getByLabelText(/current password/i), {
      target: { value: "oldpassword" }
    });

    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "short" }
    });

    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "short" }
    });

    fireEvent.click(screen.getByRole("button", { name: /change password/i }));

    expect(
      await screen.findByText(/at least 8 characters/i)
    ).toBeInTheDocument();
  });

  test("shows mismatch error", async () => {
    renderComponent();

    fireEvent.change(screen.getByLabelText(/current password/i), {
      target: { value: "oldpassword" }
    });

    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "newpassword123" }
    });

    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "differentpassword" }
    });

    fireEvent.click(screen.getByRole("button", { name: /change password/i }));

    expect(
      await screen.findByText(/do not match/i)
    ).toBeInTheDocument();
  });

  test("shows same password error", async () => {
    renderComponent();

    fireEvent.change(screen.getByLabelText(/current password/i), {
      target: { value: "samepassword" }
    });

    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "samepassword" }
    });

    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "samepassword" }
    });

    fireEvent.click(screen.getByRole("button", { name: /change password/i }));

    expect(
      await screen.findByText(/must be different from your current password/i)
    ).toBeInTheDocument();
  });

  test("successful password change", async () => {

    const mockUser = { username: "testuser" };

    Auth.currentAuthenticatedUser.mockResolvedValue(mockUser);
    Auth.changePassword.mockResolvedValue({});

    renderComponent();

    fireEvent.change(screen.getByLabelText(/current password/i), {
      target: { value: "oldpassword123" }
    });

    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "newpassword123" }
    });

    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "newpassword123" }
    });

    fireEvent.click(screen.getByRole("button", { name: /change password/i }));

    await waitFor(() => expect(Auth.currentAuthenticatedUser).toHaveBeenCalled());
    await waitFor(() => expect(Auth.changePassword).toHaveBeenCalledWith(
      mockUser,
      "oldpassword123",
      "newpassword123"
    ));

    expect(
      await screen.findByText(/password updated successfully/i)
    ).toBeInTheDocument();
  });

  test("aws error handling", async () => {

    const mockUser = { username: "testuser" };

    Auth.currentAuthenticatedUser.mockResolvedValue(mockUser);
    Auth.changePassword.mockRejectedValue(new Error("AWS error"));

    renderComponent();

    fireEvent.change(screen.getByLabelText(/current password/i), {
      target: { value: "oldpassword123" }
    });

    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "newpassword123" }
    });

    fireEvent.change(screen.getByLabelText("Confirm New Password"), {
      target: { value: "newpassword123" }
    });

    fireEvent.click(screen.getByRole("button", { name: /change password/i }));

    expect(
      await screen.findByText(/aws error/i)
    ).toBeInTheDocument();
  });

});