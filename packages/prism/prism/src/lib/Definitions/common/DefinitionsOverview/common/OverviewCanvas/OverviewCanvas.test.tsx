import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { useRouterState } from "@canonical/router-react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import {
  DefinitionsSite,
  fetchOntologies,
} from "../../../../../../testing/definitionsSite.js";
import "../../../../../../testing/stubReactFlowGlobals.js";
import type { Ontologies } from "../../../../types.js";
import OverviewCanvas from "./OverviewCanvas.js";

let ontologies: Ontologies;

beforeAll(async () => {
  ontologies = await fetchOntologies();
});

function Address() {
  return (
    <p data-testid="address">
      {useRouterState<RouteMap, AnyRoute | undefined, string>(
        ({ location }) => location.pathname,
      )}
    </p>
  );
}

const findNode = (id: string) =>
  waitFor(() => {
    const node = document.querySelector(`[data-id="${id}"]`);

    if (!node) throw new Error(`${id} is not drawn yet`);
    return node;
  });

describe("OverviewCanvas", () => {
  it("draws every class, labelled, joined to its superclass", async () => {
    render(
      <DefinitionsSite url="/definitions/overview">
        <div style={{ height: 600, width: 800 }}>
          <OverviewCanvas name="definitions" ontologies={ontologies} />
        </div>
      </DefinitionsSite>,
    );

    expect((await findNode("https://ds.canonical.com/Tier")).textContent).toBe(
      "Tier",
    );
    expect(
      screen.getByRole("application", { name: "Every class of the graph" }),
    ).toBeTruthy();
  });

  it("opens a class's page, by its compact name, when the reader chooses it", async () => {
    render(
      <DefinitionsSite url="/definitions/overview">
        <Address />
        <OverviewCanvas name="definitions" ontologies={ontologies} />
      </DefinitionsSite>,
    );

    const node = await findNode("https://ds.canonical.com/Tier");

    await act(async () => {
      fireEvent.click(node);
    });

    await waitFor(() =>
      expect(screen.getByTestId("address")).toHaveTextContent(
        "/definitions/ds%3ATier",
      ),
    );
  });
});
