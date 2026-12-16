import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanUpLenses,
  serveLens,
  serveThenHydrateLens,
} from "../../../../testing/lensSite.js";

afterEach(cleanUpLenses);

const button = encodeURIComponent("https://ds.canonical.com/Button");
const noteA = encodeURIComponent("https://example.com/a");

describe("the views of a thing in an entity lens", () => {
  it("serves the header and the first view, and hydrates them with no error and no fetch", async () => {
    const { html, browserFetches, onRecoverableError } =
      await serveThenHydrateLens(`/components/${button}`);

    expect(html).toContain("Button");
    expect(html).toContain("Starts an action.");
    expect(
      screen.getByRole("heading", { level: 1, name: "Button" }),
    ).toBeTruthy();
    expect(screen.getByText("anatomy")).toBeTruthy();
    expect(screen.getByText("Label, icon")).toBeTruthy();
    // One view: no list of views.
    expect(screen.queryByRole("navigation", { name: "Views" })).toBeNull();
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(browserFetches).not.toHaveBeenCalled();
  });

  it("lists the thing's views and marks the one on show", async () => {
    await serveThenHydrateLens(`/notes/${noteA}/article`);

    const views = screen.getByRole("navigation", { name: "Views" });

    expect(views.textContent).toBe("FactsArticleParts");
    expect(screen.getByRole("link", { name: "Article" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Facts" })).toHaveAttribute(
      "href",
      `/notes/${noteA}`,
    );
  });

  it("keeps the header mounted while the reader moves between views", async () => {
    const { browserFetches } = await serveThenHydrateLens(`/notes/${noteA}`);
    const heading = screen.getByRole("heading", { level: 1, name: "Note A" });

    await act(async () => {
      fireEvent.click(screen.getByRole("link", { name: "Parts" }));
    });

    expect(
      await screen.findByText(`Summary of https://example.com/a`),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Note A" })).toBe(
      heading,
    );
    expect(browserFetches).toHaveBeenCalledTimes(0);
  });

  it("serves a view drawn as sections, each under its heading", async () => {
    const { html, onRecoverableError } = await serveThenHydrateLens(
      `/notes/${noteA}/parts`,
    );

    expect(html).toContain("Summary of https://example.com/a");
    expect(
      screen.getByRole("heading", { level: 2, name: "Facts" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Summary" }).getAttribute("href"),
    ).toBe("#summary");
    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("serves the article view, which does not repeat the description", async () => {
    const { html } = await serveLens(`/components/${button}`);
    const article = await serveLens(`/notes/${noteA}/article`);

    expect(html).toContain("Starts an action.");
    expect(article.html).toContain(
      "The graph records no text for this thing beyond its description.",
    );
  });

  it("says when a thing has no facts", async () => {
    const { html } = await serveLens(
      `/notes/${encodeURIComponent("https://example.com/bare")}`,
    );

    expect(html).toContain("The graph records no facts about this thing.");
  });

  it("links each view to its route, the first at the thing's own address", async () => {
    await serveThenHydrateLens(`/notes/${noteA}`);

    const hrefs = screen
      .getAllByRole("link")
      .filter((link) => link.closest('nav[aria-label="Views"]'))
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toEqual([
      `/notes/${noteA}`,
      `/notes/${noteA}/article`,
      `/notes/${noteA}/parts`,
    ]);
  });

  it("says when nothing in the graph has the address, with a 404", async () => {
    const { status } = await serveLens(
      `/notes/${encodeURIComponent("https://example.com/none")}`,
    );
    const { html, onRecoverableError } = await serveThenHydrateLens(
      `/notes/${encodeURIComponent("https://example.com/none")}`,
    );

    expect(html).toContain(
      "Nothing in the graph has the address <code>https://example.com/none</code>",
    );
    expect(status).toBe(404);
    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("serves the unavailable message when the graph fails, without its words", async () => {
    const { html } = await serveLens(`/notes/${noteA}`, {
      hold: () => Promise.reject(new Error("secret upstream detail")),
    });

    expect(html).toContain("The graph did not answer.");
    expect(html).not.toContain("secret upstream detail");
  });
});
