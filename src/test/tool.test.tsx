// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test } from "vitest";
import { LocaleProvider } from "../i18n/LocaleProvider";
import { LOCALE_STORAGE_KEY } from "../i18n/messages";
import { App } from "../ui/App";

beforeEach(() => {
  localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
  render(
    <LocaleProvider>
      <App />
    </LocaleProvider>,
  );
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

test("keeps the format and the table shown while a number is typed again", async () => {
  await userEvent.selectOptions(screen.getByTestId("format"), "sql");
  await userEvent.click(screen.getByTestId("dialect-standard"));
  await userEvent.click(screen.getByTestId("show-Orders"));
  await userEvent.clear(screen.getByTestId("count-Customers"));
  expect(screen.queryByTestId("format")).toBeNull();
  await userEvent.type(screen.getByTestId("count-Customers"), "50");
  expect(screen.getByTestId<HTMLSelectElement>("format").value).toBe("sql");
  expect(screen.getByTestId("dialect-standard").getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByTestId("show-Orders").getAttribute("aria-pressed")).toBe("true");
});

test("warns when the Power Apps formula is long enough to slow the Studio", async () => {
  await userEvent.selectOptions(screen.getByTestId("format"), "powerapps");
  expect(screen.getByTestId("long-formula").textContent).toContain("256 000");
  expect(screen.getByTestId("long-formula").querySelector("a")?.href).toContain(
    "learn.microsoft.com",
  );
  const lines = screen.getByTestId("count-OrderLines");
  await userEvent.clear(lines);
  await userEvent.type(lines, "500");
  expect(screen.queryByTestId("long-formula")).toBeNull();
  await userEvent.clear(lines);
  await userEvent.type(lines, "2000");
  await userEvent.selectOptions(screen.getByTestId("format"), "json");
  expect(screen.queryByTestId("long-formula")).toBeNull();
});
