import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  bareNote,
  button,
  buttonIcon,
  longNote,
  renderThing,
} from "../../testing/graph/index.js";
import Row from "./Row.js";
import RowView from "./RowView.js";
import type { RowViewProps } from "./types.js";

describe("Row", () => {
  it("shows the label, linked, then the category and the status", async () => {
    await renderThing(button.uri, (node) => (
      <Row data-testid="row" node={node} />
    ));

    expect(screen.getByTestId("row").textContent).toBe(
      "Button Component Documented",
    );
    expect(
      screen.getByRole("link", { name: "Button" }).getAttribute("href"),
    ).toBe(`/components/${encodeURIComponent(button.uri)}`);
  });

  it("draws a status that names a thing as that thing's label, as text", async () => {
    await renderThing(buttonIcon.uri, (node) => (
      <Row data-testid="row" node={node} />
    ));

    expect(screen.getByTestId("row").textContent).toBe(
      "Button icon Subcomponent Draft",
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("leaves out a status the thing does not have, and links nowhere without a home", async () => {
    await renderThing(bareNote.uri, (node) => (
      <Row data-testid="row" node={node} />
    ));

    expect(screen.getByTestId("row").textContent).toBe("Bare note Note");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keeps a long label whole", async () => {
    await renderThing(longNote.uri, (node) => (
      <Row data-testid="row" node={node} />
    ));

    expect(screen.getByTestId("row").textContent).toContain(
      longNote._meta.slots.label,
    );
  });

  it("draws no link when told not to", async () => {
    await renderThing(button.uri, (node) => <Row linked={false} node={node} />);

    expect(screen.queryByRole("link")).toBeNull();
  });

  it("draws the nearest class's override", async () => {
    const BlockRow = (props: RowViewProps) => (
      <RowView {...props} data-testid="block-row" />
    );
    const ComponentRow = (props: RowViewProps) => (
      <RowView {...props} data-testid="component-row" />
    );

    await renderThing(button.uri, (node) => <Row node={node} />, {
      overrides: {
        "ds:UIBlock": { row: BlockRow },
        "https://ds.canonical.com/Component": { row: ComponentRow },
      },
    });

    expect(screen.getByTestId("component-row")).toBeTruthy();
    expect(screen.queryByTestId("block-row")).toBeNull();
  });
});
