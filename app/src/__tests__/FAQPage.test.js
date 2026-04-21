import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FAQPage from "../pages/FAQPage";

function renderComponent() {
  return render(
    <MemoryRouter>
      <FAQPage />
    </MemoryRouter>
  );
}

beforeAll(() => {
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterAll(() => {
  console.warn.mockRestore();
});

describe("FAQPage", () => {

  test("renders FAQ page header", () => {
    renderComponent();

    expect(screen.getByRole("heading", { name: /faq/i })).toBeInTheDocument();
    expect(
      screen.getByText(/quick answers for park pro/i)
    ).toBeInTheDocument();
  });

  test("renders all FAQ questions", () => {
    renderComponent();

    expect(screen.getByText(/what is park pro/i)).toBeInTheDocument();
    expect(screen.getByText(/how do i search for parking lots/i)).toBeInTheDocument();
    expect(screen.getByText(/how do reservations work/i)).toBeInTheDocument();
    expect(screen.getByText(/can i save favorite parking lots/i)).toBeInTheDocument();
  });

  test("first FAQ starts open", () => {
    renderComponent();

    expect(
      screen.getByText(/parkpro is a smart parking management app/i)
    ).toBeInTheDocument();
  });

  test("clicking a question toggles it open", () => {
    renderComponent();

    const secondQuestion = screen.getByText(/how do i search for parking lots/i);

    fireEvent.click(secondQuestion);

    expect(
      screen.getByText(/you’ll be able to use the search bar/i)
    ).toBeInTheDocument();
  });

  test("clicking an open question closes it", () => {
    renderComponent();

    const firstQuestion = screen.getByText(/what is park pro/i);

    fireEvent.click(firstQuestion);

    expect(
      screen.queryByText(/parkpro is a smart parking management app/i)
    ).not.toBeInTheDocument();
  });

  test("only one FAQ can be open at a time", () => {
    renderComponent();

    const secondQuestion = screen.getByText(/how do i search for parking lots/i);

    fireEvent.click(secondQuestion);

    expect(
      screen.getByText(/you’ll be able to use the search bar/i)
    ).toBeInTheDocument();

    expect(
      screen.queryByText(/parkpro is a smart parking management app/i)
    ).not.toBeInTheDocument();
  });

  test("back to home link exists", () => {
    renderComponent();

    const link = screen.getByRole("link", { name: /back to home/i });

    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/home");
  });

});