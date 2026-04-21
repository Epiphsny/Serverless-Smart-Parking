import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DriverProfilePage from "../pages/DriverProfilePage";
import { Auth } from "aws-amplify";

jest.mock("aws-amplify", () => ({
  Amplify: {
    configure: jest.fn()
  },
  Auth: {
    currentAuthenticatedUser: jest.fn(),
    updateUserAttributes: jest.fn()
  }
}));

function renderComponent() {
  return render(
    <MemoryRouter>
      <DriverProfilePage />
    </MemoryRouter>
  );
}

beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterAll(() => {
  console.error.mockRestore();
  console.warn.mockRestore();
});

describe("DriverProfilePage", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("shows loading state initially", () => {
    Auth.currentAuthenticatedUser.mockResolvedValue({
      attributes: {}
    });

    renderComponent();

    expect(screen.getByText(/loading profile/i)).toBeInTheDocument();
  });

  test("loads and displays user profile", async () => {

    const mockUser = {
      attributes: {
        email: "test@unb.ca",
        given_name: "John",
        family_name: "Doe",
        phone_number: "+15555555555"
      }
    };

    Auth.currentAuthenticatedUser.mockResolvedValue(mockUser);

    renderComponent();

    expect(await screen.findByDisplayValue("test@unb.ca")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("John")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Doe")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("+15555555555")).toBeInTheDocument();
  });

  test("allows phone number to change", async () => {

    const mockUser = {
      attributes: {
        email: "test@unb.ca",
        given_name: "John",
        family_name: "Doe",
        phone_number: "+15555555555"
      }
    };

    Auth.currentAuthenticatedUser.mockResolvedValue(mockUser);

    renderComponent();

    const phoneInput = await screen.findByLabelText(/phone number/i);

    fireEvent.change(phoneInput, {
      target: { value: "+16666666666" }
    });

    expect(phoneInput.value).toBe("+16666666666");
  });

  test("successful profile save", async () => {

    const mockUser = {
      attributes: {
        email: "test@unb.ca",
        given_name: "John",
        family_name: "Doe",
        phone_number: "+15555555555"
      }
    };

    Auth.currentAuthenticatedUser.mockResolvedValue(mockUser);
    Auth.updateUserAttributes.mockResolvedValue({});

    renderComponent();

    const phoneInput = await screen.findByLabelText(/phone number/i);

    fireEvent.change(phoneInput, {
      target: { value: "+17777777777" }
    });

    fireEvent.click(screen.getByRole("button", { name: /save profile/i }));

    await waitFor(() => {
      expect(Auth.updateUserAttributes).toHaveBeenCalledWith(mockUser, {
        phone_number: "+17777777777"
      });
    });

    expect(
      await screen.findByText(/profile updated successfully/i)
    ).toBeInTheDocument();
  });

  test("shows message when no changes made", async () => {

    const mockUser = {
      attributes: {
        email: "test@unb.ca",
        given_name: "John",
        family_name: "Doe",
        phone_number: ""
      }
    };

    Auth.currentAuthenticatedUser.mockResolvedValue(mockUser);

    renderComponent();

    await screen.findByLabelText(/phone number/i);

    fireEvent.click(screen.getByRole("button", { name: /save profile/i }));

    expect(
      await screen.findByText(/no profile changes to save/i)
    ).toBeInTheDocument();
  });

  test("handles AWS save error", async () => {

    const mockUser = {
      attributes: {
        email: "test@unb.ca",
        given_name: "John",
        family_name: "Doe",
        phone_number: "+15555555555"
      }
    };

    Auth.currentAuthenticatedUser.mockResolvedValue(mockUser);
    Auth.updateUserAttributes.mockRejectedValue(new Error("AWS error"));

    renderComponent();

    const phoneInput = await screen.findByLabelText(/phone number/i);

    fireEvent.change(phoneInput, {
      target: { value: "+19999999999" }
    });

    fireEvent.click(screen.getByRole("button", { name: /save profile/i }));

    expect(
      await screen.findByText(/aws error/i)
    ).toBeInTheDocument();
  });

  test("back navigation links exist", async () => {

    Auth.currentAuthenticatedUser.mockResolvedValue({
      attributes: {}
    });

    renderComponent();

    await screen.findByLabelText(/phone number/i);

    expect(
      screen.getByRole("link", { name: /back to settings/i })
    ).toHaveAttribute("href", "/settings");

    expect(
      screen.getByRole("link", { name: /back to home/i })
    ).toHaveAttribute("href", "/home");
  });

});