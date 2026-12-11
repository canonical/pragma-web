import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanUpLenses,
  serveLens,
  serveThenHydrateLens,
} from "../../testing/lensSite.js";

afterEach(cleanUpLenses);

describe("the Definitions lens", () => {
  it("serves the tree of terms beside its list page and hydrates them with no error and no fetch", async () => {
    const { html, browserFetches, onRecoverableError } =
      await serveThenHydrateLens("/definitions");

    expect(html).toContain("Design system");
    const terms = screen.getByRole("navigation", { name: "Terms" });
    expect(terms.textContent).toContain("UIBlock");
    expect(screen.getByRole("link", { name: "Component" })).toHaveAttribute(
      "href",
      "/definitions/ds%3AComponent",
    );
    expect(screen.getByRole("link", { name: "overview" })).toHaveAttribute(
      "href",
      "/definitions/overview",
    );
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(browserFetches).not.toHaveBeenCalled();
  });

  it("draws a class under its superclass, and an ontology with no label by its prefix", async () => {
    await serveThenHydrateLens("/definitions");

    const block = screen.getByRole("link", { name: "UIBlock" }).closest("li");
    expect(block?.textContent).toContain("Component");
    expect(block?.textContent).toContain("Subcomponent");
    expect(screen.getByRole("heading", { name: "ex" })).toBeTruthy();
  });

  it("serves a class's inspector and neighbourhood, and hydrates them with no error and no fetch", async () => {
    const { html, browserFetches, onRecoverableError } =
      await serveThenHydrateLens("/definitions/ds:Component");

    expect(html).toContain("It has an anatomy.");
    expect(
      screen.getByRole("heading", { level: 1, name: "Component" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Component" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const table = screen.getByRole("table");
    expect(table.textContent).toContain("tier");
    expect(table.textContent).toContain("anatomies (inherited)");
    expect(table.textContent).toContain(
      "http://www.w3.org/2001/XMLSchema#string",
    );
    const neighbourhood = screen.getByRole("region", { name: "Neighbourhood" });
    expect(neighbourhood.textContent).toContain("Broaderds:UIBlock");
    expect(neighbourhood.textContent).toContain(
      "Points tods:Tier through tier",
    );
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(browserFetches).not.toHaveBeenCalled();
  });

  it("shows what points to a class and what specialises it", async () => {
    const tier = await serveLens("/definitions/ds:Tier");
    const block = await serveLens("/definitions/ds:UIBlock");

    expect(tier.html).toContain("ds:Component</a></span> through tier");
    expect(block.html).toContain("Yes");
    expect(block.html).toContain("ds:Subcomponent");
    expect(tier.html).toContain("The class has no properties.");
  });

  it("serves a property's inspector", async () => {
    const { html, onRecoverableError } = await serveThenHydrateLens(
      `/definitions/${encodeURIComponent("https://ds.canonical.com/tier")}`,
    );

    expect(html).toContain("The tier a component belongs to.");
    expect(html).toContain("Property");
    expect(screen.getByRole("link", { name: "ds:Tier" })).toBeTruthy();
    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("serves a property with no label or definition", async () => {
    const { html } = await serveLens(
      `/definitions/${encodeURIComponent("https://ds.canonical.com/anatomy")}`,
    );

    expect(html).toContain("The graph records no definition.");
  });

  it("answers 404, saying the graph has no such term", async () => {
    const { html, status } = await serveLens("/definitions/ds:Nothing");

    expect(status).toBe(404);
    expect(html).toContain(
      "The graph has no class or property <code>ds:Nothing</code>",
    );
  });

  it("hydrates the page of a term the graph does not have with no error", async () => {
    const { onRecoverableError } = await serveThenHydrateLens(
      "/definitions/ds:Nothing",
    );

    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("keeps the tree mounted while the reader moves from term to term", async () => {
    await serveThenHydrateLens("/definitions/ds:Component");
    const tree = screen.getByRole("navigation", { name: "Terms" });

    await act(async () => {
      fireEvent.click(screen.getByRole("link", { name: "Tier" }));
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Tier" }),
    ).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Terms" })).toBe(tree);
  });

  it("serves the unavailable message when the graph fails, without its words", async () => {
    const { html } = await serveLens("/definitions/ds:Component", {
      hold: () => Promise.reject(new Error("secret upstream detail")),
    });

    expect(html).toContain("The graph did not answer.");
    expect(html).not.toContain("secret upstream detail");
  });
});
