import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  bareNote,
  button,
  buttonIcon,
  renderThing,
} from "../../testing/graph/index.js";
import Card from "./Card.js";
import CardView from "./CardView.js";
import type { CardViewProps } from "./types.js";

const terms = (card: HTMLElement): [string, string][] =>
  [...card.querySelectorAll("dt")].map((term) => [
    term.textContent ?? "",
    term.nextElementSibling?.textContent ?? "",
  ]);

describe("Card", () => {
  it("shows every slot the thing has, facts cut to three", async () => {
    await renderThing(button.uri, (node) => (
      <Card data-testid="card" node={node} />
    ));

    const card = screen.getByTestId("card");
    // Without a site's text component, the description is plain text.
    expect(
      within(card)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Button"]);
    expect(card.textContent).toContain("Component Global");
    expect(card.textContent).toContain(
      "To go to another page, use a [link](ds:Link); ds:Link in a sentence stays text.",
    );
    expect(terms(card)).toEqual([
      ["Version", "1.4.0"],
      ["Status", "Documented"],
      ["tier", "Global"],
      ["anatomy", "Label, icon"],
      ["since", "0.12.0"],
    ]);
  });

  it("draws a status that names a thing as that thing's chip", async () => {
    await renderThing(buttonIcon.uri, (node) => (
      <Card data-testid="card" node={node} />
    ));

    const status = screen.getByRole("definition");
    expect(status.textContent).toBe("Draft");
    expect(status.textContent).not.toContain("https://");
  });

  it("gives a slot the thing does not have no room", async () => {
    await renderThing(bareNote.uri, (node) => (
      <Card data-testid="card" node={node} />
    ));

    const card = screen.getByTestId("card");
    expect(card.textContent).toBe("Bare noteNote");
    expect(card.querySelector("dl")).toBeNull();
    expect(within(card).queryByRole("link")).toBeNull();
  });

  it("lets an override for an ancestor add its own parts to the plain card", async () => {
    const BlockCard = ({ children, ...props }: CardViewProps) => (
      <CardView {...props} data-testid="card">
        <p>Drawn for every block</p>
        {children}
      </CardView>
    );

    await renderThing(buttonIcon.uri, (node) => <Card node={node} />, {
      overrides: { "ds:UIBlock": { card: BlockCard } },
    });

    const card = screen.getByTestId("card");
    expect(card.textContent).toContain("Button icon");
    expect(card.textContent).toContain("Drawn for every block");
  });
});
