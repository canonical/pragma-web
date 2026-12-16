import {
  createMemoryAdapter,
  createRouter,
  route,
} from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LinkByName from "./LinkByName.js";

const routes = {
  home: route({ url: "/", content: () => null }),
  term: route({ url: "/terms/:term", content: () => null }),
} as const;

describe("LinkByName", () => {
  it("links to a route named at run time, with its params and the anchor's props", () => {
    const router = createRouter(routes, { adapter: createMemoryAdapter("/") });
    const name: string = "term";

    render(
      <RouterProvider router={router}>
        <LinkByName aria-current="page" params={{ term: "ds:Tier" }} to={name}>
          Tier
        </LinkByName>
      </RouterProvider>,
    );

    const link = screen.getByRole("link", { name: "Tier" });

    expect(link).toHaveAttribute("href", "/terms/ds%3ATier");
    expect(link).toHaveAttribute("aria-current", "page");
  });

  it("carries the search params it is given", () => {
    const router = createRouter(routes, { adapter: createMemoryAdapter("/") });

    render(
      <RouterProvider router={router}>
        <LinkByName params={{}} search={{ after: "100" }} to="home">
          Next
        </LinkByName>
      </RouterProvider>,
    );

    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/?after=100",
    );
  });
});
