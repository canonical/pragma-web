import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  bareNote,
  button,
  buttonIcon,
  renderThing,
} from "../../testing/graph/index.js";
import { Card, CardView } from "../Card/index.js";
import { Chip, ChipView } from "../Chip/index.js";
import { PageHeader } from "../PageHeader/index.js";
import { Row } from "../Row/index.js";
import type { ProjectionOverrides } from "./types.js";

describe("Prism", () => {
  it("draws a thing of a class no site wrote anything for in all four projections", async () => {
    await renderThing(bareNote.uri, (node) => (
      <>
        <PageHeader node={node} />
        <Chip data-testid="chip" node={node} />
        <Row data-testid="row" node={node} />
        <Card data-testid="card" node={node} />
      </>
    ));

    expect(
      screen.getByRole("heading", { level: 1, name: "Bare note" }),
    ).toBeTruthy();
    expect(screen.getByTestId("chip").textContent).toBe("Bare note");
    expect(screen.getByTestId("row").textContent).toBe("Bare note Note");
    expect(screen.getByTestId("card").textContent).toBe("Bare noteNote");
  });

  it("applies each projection's override from the nearest class that has one", async () => {
    const overrides: ProjectionOverrides = {
      "ds:UIBlock": {
        chip: (props) => <ChipView {...props} data-testid="block-chip" />,
        card: (props) => <CardView {...props} data-testid="block-card" />,
      },
      "ds:Subcomponent": {
        chip: (props) => (
          <ChipView {...props} data-testid="subcomponent-chip" />
        ),
      },
    };

    await renderThing(
      buttonIcon.uri,
      (node) => (
        <>
          <Chip node={node} />
          <Card node={node} />
        </>
      ),
      { overrides },
    );

    // The subcomponent's own chip wins; its card comes from the block.
    expect(screen.getByTestId("subcomponent-chip")).toBeTruthy();
    expect(screen.queryByTestId("block-chip")).toBeNull();
    expect(screen.getByTestId("block-card")).toBeTruthy();
  });

  it("leaves things of other classes to the plain projections", async () => {
    await renderThing(bareNote.uri, (node) => <Chip node={node} />, {
      overrides: {
        "ds:UIBlock": {
          chip: () => <span data-testid="block-chip" />,
        },
      },
    });

    expect(screen.queryByTestId("block-chip")).toBeNull();
    expect(screen.getByText("Bare note")).toBeTruthy();
  });

  it("matches a class by its IRI as well as by its compact name", async () => {
    await renderThing(button.uri, (node) => <Chip node={node} />, {
      overrides: {
        "https://ds.canonical.com/UIBlock": {
          chip: () => <span data-testid="by-iri" />,
        },
      },
    });

    expect(screen.getByTestId("by-iri")).toBeTruthy();
  });
});
