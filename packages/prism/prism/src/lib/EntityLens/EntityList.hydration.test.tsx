import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanUpLenses,
  serveLens,
  serveThenHydrateLens,
} from "../../testing/lensSite.js";

afterEach(cleanUpLenses);

describe("the list of an entity lens", () => {
  it("serves the things of its class and hydrates them with no error and no fetch", async () => {
    const { html, browserFetches, onRecoverableError } =
      await serveThenHydrateLens("/components");

    expect(html).toContain("<h1");
    expect(html).toContain("Components");
    expect(html).toContain("Button");
    expect(html).toContain("Link");
    expect(screen.getByRole("table", { name: "Components" })).toBeTruthy();
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(browserFetches).not.toHaveBeenCalled();
  });

  it("links each thing to its page", async () => {
    await serveThenHydrateLens("/components");

    expect(
      screen.getByRole("link", { name: "Button" }).getAttribute("href"),
    ).toBe("/components/https%3A%2F%2Fds.canonical.com%2FButton");
  });

  it("embeds the records it answered and no upstream error", async () => {
    const { records } = await serveLens("/components");

    expect(Object.keys(records)).toContain("https://ds.canonical.com/Button");
    expect(Object.keys(records)).not.toContain("https://example.com/a");
  });

  it("draws the things as cards once the reader asks for them", async () => {
    await serveThenHydrateLens("/components");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    });

    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByRole("list", { name: "Components" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cards" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Table" }));
    });

    expect(screen.getByRole("table", { name: "Components" })).toBeTruthy();
  });

  it("offers no layout switch before scripts run", async () => {
    const { html } = await serveLens("/components");

    expect(html).not.toContain("Show as");
  });

  it("loads the next page of the graph when the reader asks", async () => {
    const { html, browserFetches } = await serveThenHydrateLens("/notes");

    expect(html).toContain("Load more");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    });
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /Load/ })).toBeNull(),
    );
    expect(browserFetches).toHaveBeenCalledTimes(1);
  });

  it("says so when the class has nothing yet", async () => {
    const { html, onRecoverableError } = await serveThenHydrateLens("/stages");

    expect(html).toContain("The graph has nothing of this kind yet.");
    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("says so when the graph has no such class", async () => {
    const { html, onRecoverableError } = await serveThenHydrateLens("/missing");

    expect(html).toContain("The graph has no class <code>ex:Missing</code>");
    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("serves the unavailable message when the graph fails, without its words, then fetches once in the browser", async () => {
    const { html, browserFetches, onRecoverableError } =
      await serveThenHydrateLens("/components", {
        serverHold: () => Promise.reject(new Error("secret upstream detail")),
      });

    expect(html).toContain("The graph did not answer.");
    expect(html).not.toContain("secret upstream detail");
    expect(await screen.findByText("Button")).toBeTruthy();
    expect(browserFetches).toHaveBeenCalledTimes(1);
    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("keeps the unavailable message when the browser's query fails too", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await serveThenHydrateLens("/components", {
      serverHold: () => Promise.reject(new Error("down")),
      browserHold: () => Promise.reject(new Error("still down")),
    });

    expect(await screen.findByText(/The graph did not answer/)).toBeTruthy();
    expect(screen.queryByText("still down")).toBeNull();
    error.mockRestore();
  });
});
