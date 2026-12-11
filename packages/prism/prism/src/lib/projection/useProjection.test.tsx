import { route } from "@canonical/router-core";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { button, renderThing } from "../../testing/graph/index.js";
import { Chip } from "../Chip/index.js";

const page = () => null;

describe("useProjection", () => {
  it("refuses a class claimed by its IRI on one route and its compact name on another", async () => {
    const routes = {
      plain: route({ url: "/plain", content: page }),
      byName: route({
        url: "/blocks/:uri",
        content: page,
        meta: { home: "ds:UIBlock" },
      }),
      byIri: route({
        url: "/ui-blocks/:uri",
        content: page,
        meta: { home: "https://ds.canonical.com/UIBlock" },
      }),
    };
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      renderThing(button.uri, (node) => <Chip node={node} />, { routes }),
    ).rejects.toThrow(
      'class "ds:UIBlock" is claimed by both "byName" and "byIri", once by its IRI',
    );
    error.mockRestore();
  });

  it("links to the one home route of a class named one way", async () => {
    await renderThing(button.uri, (node) => <Chip node={node} />, {
      routes: {
        plain: route({ url: "/plain", content: page }),
        block: route({
          url: "/blocks/:uri",
          content: page,
          meta: { home: "ds:UIBlock" },
        }),
      },
    });

    expect(
      screen.getByRole("link", { name: "Button" }).getAttribute("href"),
    ).toBe(`/blocks/${encodeURIComponent(button.uri)}`);
  });
});
