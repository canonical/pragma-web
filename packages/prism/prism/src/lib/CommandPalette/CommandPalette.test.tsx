import {
  createMemoryAdapter,
  createRouter,
  route,
} from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import setCookie from "../../testing/setCookie.js";
import {
  notFoundRoute,
  SiteOutlet,
  siteRoutes,
} from "../../testing/siteRoutes.js";
import CommandPalette from "./CommandPalette.js";

const routes = {
  ...siteRoutes,
  search: route({ url: "/search", content: () => <h1>Search page</h1> }),
} as const;

function renderPalette() {
  const router = createRouter(routes, {
    adapter: createMemoryAdapter("/plain"),
    notFound: notFoundRoute,
  });

  render(
    <RouterProvider router={router}>
      <CommandPalette search="search" />
      <SiteOutlet />
    </RouterProvider>,
  );

  return router;
}

const dialog = () => document.querySelector("dialog") as HTMLDialogElement;

describe("CommandPalette", () => {
  it("is a link to the search page until a script opens the dialog", async () => {
    renderPalette();
    await screen.findByRole("heading", { name: "Plain" });

    const trigger = screen.getByRole("link", { name: "Search" });
    expect(trigger.getAttribute("href")).toBe("/search");
    expect(trigger.getAttribute("aria-keyshortcuts")).toBe("/");
    expect(dialog().open).toBe(false);
    expect(dialog().querySelector("form")?.getAttribute("action")).toBe(
      "/search",
    );

    fireEvent.click(trigger);
    expect(dialog().open).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
  });

  it("opens on / from anywhere but a field", async () => {
    renderPalette();
    await screen.findByRole("heading", { name: "Plain" });

    const field = document.createElement("input");
    document.body.append(field);
    fireEvent.keyDown(field, { key: "/" });
    expect(dialog().open).toBe(false);
    field.remove();

    fireEvent.keyDown(document, { key: "/" });
    expect(dialog().open).toBe(true);
  });

  it("filters the lenses as the reader types and opens the chosen one", async () => {
    const router = renderPalette();
    await screen.findByRole("heading", { name: "Plain" });
    fireEvent.click(screen.getByRole("link", { name: "Search" }));

    const combobox = screen.getByRole("combobox");
    fireEvent.change(combobox, { target: { value: "co" } });

    const options = screen.getAllByRole("option", { hidden: true });
    expect(options.map((option) => option.textContent)).toEqual([
      "Components",
      "Code standards",
    ]);
    expect(combobox.getAttribute("aria-expanded")).toBe("true");
    expect(combobox.hasAttribute("aria-activedescendant")).toBe(false);

    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    fireEvent.keyDown(combobox, { key: "ArrowUp" });
    expect(combobox.getAttribute("aria-activedescendant")).toBe(options[0]?.id);
    expect(options[0]?.getAttribute("aria-selected")).toBe("true");

    fireEvent.submit(combobox);
    await waitFor(() => {
      expect(router.getState().location.pathname).toBe("/components");
    });
    expect(dialog().open).toBe(false);
  });

  it("opens a lens on a click", async () => {
    const router = renderPalette();
    await screen.findByRole("heading", { name: "Plain" });
    fireEvent.click(screen.getByRole("link", { name: "Search" }));

    fireEvent.click(screen.getByRole("option", { name: "Home", hidden: true }));
    await waitFor(() => {
      expect(router.getState().location.pathname).toBe("/");
    });
  });

  it("sends a query no lens is chosen for to the search page", async () => {
    const router = renderPalette();
    await screen.findByRole("heading", { name: "Plain" });
    fireEvent.click(screen.getByRole("link", { name: "Search" }));

    const combobox = screen.getByRole("combobox");
    fireEvent.change(combobox, { target: { value: "tokens" } });
    expect(combobox.getAttribute("aria-expanded")).toBe("false");

    fireEvent.submit(combobox);
    await screen.findByRole("heading", { name: "Search page" });
    expect(router.getState().location.href).toBe("/search?q=tokens");
  });

  it("closes on a click on the backdrop and starts empty again", async () => {
    renderPalette();
    await screen.findByRole("heading", { name: "Plain" });
    fireEvent.click(screen.getByRole("link", { name: "Search" }));
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "home" },
    });

    fireEvent.click(dialog());
    expect(dialog().open).toBe(false);
    fireEvent(dialog(), new Event("close"));

    fireEvent.click(screen.getByRole("link", { name: "Search" }));
    expect((screen.getByRole("combobox") as HTMLInputElement).value).toBe("");
  });

  it("closes on Escape and gives focus back to the link", async () => {
    renderPalette();
    await screen.findByRole("heading", { name: "Plain" });
    const trigger = screen.getByRole("link", { name: "Search" });
    fireEvent.click(trigger);
    expect(document.activeElement).toBe(screen.getByRole("combobox"));

    // A browser closes a modal dialog on Escape through its cancel event.
    fireEvent(dialog(), new Event("cancel"));
    dialog().close();

    expect(dialog().open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("gives focus back to the element that had it when / opened the palette", async () => {
    renderPalette();
    await screen.findByRole("heading", { name: "Plain" });
    const elsewhere = document.createElement("button");
    document.body.append(elsewhere);
    elsewhere.focus();

    fireEvent.keyDown(elsewhere, { key: "/" });
    expect(dialog().open).toBe(true);
    dialog().close();

    expect(document.activeElement).toBe(elsewhere);
    elsewhere.remove();
  });

  it("does not open on / when the reader turned shortcuts off", async () => {
    setCookie("shortcuts", "off");
    renderPalette();
    await screen.findByRole("heading", { name: "Plain" });

    fireEvent.keyDown(document, { key: "/" });
    expect(dialog().open).toBe(false);
    setCookie("shortcuts", undefined);
  });

  it("leaves a modified click to the browser", async () => {
    renderPalette();
    await screen.findByRole("heading", { name: "Plain" });

    fireEvent.click(screen.getByRole("link", { name: "Search" }), {
      ctrlKey: true,
    });
    expect(dialog().open).toBe(false);
  });
});
