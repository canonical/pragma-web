import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  bareNote,
  blankNote,
  button,
  buttonIcon,
  renderThing,
  textColour,
} from "../../testing/graph/index.js";
import Chip from "./Chip.js";
import ChipView from "./ChipView.js";
import type { ChipViewProps } from "./types.js";

describe("Chip", () => {
  it("shows the thing's label, linked to the home route of its nearest class", async () => {
    await renderThing(buttonIcon.uri, (node) => <Chip node={node} />);

    const link = screen.getByRole("link", { name: "Button icon" });
    expect(link.getAttribute("href")).toBe(
      `/components/${encodeURIComponent(buttonIcon.uri)}`,
    );
  });

  it("finds a home route named by the class's IRI", async () => {
    await renderThing(textColour.uri, (node) => <Chip node={node} />);

    expect(
      screen.getByRole("link", { name: "Text colour" }).getAttribute("href"),
    ).toBe(`/tokens/${encodeURIComponent(textColour.uri)}`);
  });

  it("draws no link for a class with no home route, or when told not to", async () => {
    await renderThing(bareNote.uri, (node) => (
      <p>
        See <Chip node={node} /> and <Chip linked={false} node={node} />
      </p>
    ));

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText(/^See/).textContent).toBe(
      "See Bare note and Bare note",
    );
  });

  it("names a thing with an empty label by its compact name", async () => {
    await renderThing(blankNote.uri, (node) => <Chip node={node} />);

    expect(screen.getByText("ex:blank")).toBeTruthy();
  });

  it("passes native props to its root", async () => {
    await renderThing(button.uri, (node) => (
      <Chip data-testid="chip" node={node} title="A button" />
    ));

    const chip = screen.getByTestId("chip");
    expect(chip.getAttribute("title")).toBe("A button");
    expect(within(chip).getByRole("link").textContent).toBe("Button");
  });

  it("draws an override in place of the plain chip, with the same props", async () => {
    const MarkedChip = (props: ChipViewProps) => (
      <span data-testid="override">
        <ChipView {...props} />*
      </span>
    );

    await renderThing(button.uri, (node) => <Chip node={node} />, {
      overrides: { "ds:UIBlock": { chip: MarkedChip } },
    });

    const override = screen.getByTestId("override");
    expect(override.textContent).toBe("Button*");
    expect(within(override).getByRole("link", { name: "Button" })).toBeTruthy();
  });
});
