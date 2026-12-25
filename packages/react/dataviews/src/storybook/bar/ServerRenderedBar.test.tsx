import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ServerRenderedBar from "./ServerRenderedBar.js";

// Vitest empties a stylesheet it imports, so the import of this one puts the
// sheet's own text in the document.
vi.mock("../noScripts.css", () => {
  const sheet = document.createElement("style");
  sheet.textContent = readFileSync(
    createRequire(import.meta.url).resolve("../noScripts.css"),
    "utf8",
  );
  document.head.append(sheet);
  return {};
});

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

/** The bar's search form, inside its search landmark. */
const findSearchForm = (): HTMLFormElement => {
  const form = document.querySelector("search > form");
  if (!(form instanceof HTMLFormElement)) {
    throw new Error("the bar draws no search form");
  }
  return form;
};

describe("ServerRenderedBar", () => {
  it("draws the bar's markup in memory, with nothing to lead to", () => {
    render(<ServerRenderedBar />);
    expect(document.querySelector("search")).toBeNull();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("draws the bar's markup at an address, at its width", () => {
    const { container } = render(
      <ServerRenderedBar
        href="/machines?status=deployed"
        inlineSize="22.5rem"
      />,
    );
    expect(findSearchForm()).toHaveAttribute("method", "get");
    expect(
      screen.getByRole("link", { name: "Remove status is deployed" }),
    ).toBeInTheDocument();
    expect((container.firstElementChild as HTMLElement).style.inlineSize).toBe(
      "22.5rem",
    );
  });

  it("hides the controls that need scripts", () => {
    render(<ServerRenderedBar href="/machines?memory__gte=8+GiB" />);
    // Two: in the disclosure and in the narrow form's sheet, both closed.
    const clears = screen.getAllByText("Clear memory from (MiB)", {
      selector: ".clear > *",
    });
    expect(clears).toHaveLength(2);
    for (const clear of clears) {
      expect(clear.parentElement).toHaveStyle({ display: "none" });
    }
  });

  it("speaks the story's words", () => {
    render(
      <ServerRenderedBar
        messages={{ clearFiltersAndSearch: "Tout effacer" }}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Tout effacer" }),
    ).toBeInTheDocument();
  });

  it("leaves a press outside a link to the page", () => {
    render(<ServerRenderedBar href="/machines?status=deployed" />);
    expect(fireEvent.click(findSearchForm())).toBe(true);
  });

  it("follows a link and a submitted form within the frame", () => {
    render(<ServerRenderedBar href="/machines?status=deployed" />);
    expect(
      fireEvent.click(
        screen.getByRole("link", { name: "Remove status is deployed" }),
      ),
    ).toBe(false);
    expect(fireEvent.submit(findSearchForm())).toBe(false);
  });
});
