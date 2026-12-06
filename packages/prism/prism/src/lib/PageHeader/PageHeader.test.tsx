import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  bareNote,
  blankNote,
  button,
  buttonIcon,
  noteA,
  renderThing,
  selfNote,
} from "../../testing/graph/index.js";
import PageHeader from "./PageHeader.js";
import PageHeaderView from "./PageHeaderView.js";
import type { PageHeaderViewProps } from "./types.js";

describe("PageHeader", () => {
  it("heads the page with the label, after the parents, with the other slots", async () => {
    await renderThing(buttonIcon.uri, (node) => <PageHeader node={node} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Button icon" }),
    ).toBeTruthy();
    const parents = screen.getByRole("navigation", { name: "Parents" });
    expect(within(parents).getByRole("link", { name: "Button" })).toBeTruthy();
    expect(screen.getByRole("banner").textContent).toContain(
      "Subcomponent Global",
    );
    expect(screen.getByRole("term").textContent).toBe("Status");
    expect(screen.getByRole("definition").textContent).toBe("Draft");
    expect(
      screen.getByText("The icon drawn before a button's label."),
    ).toBeTruthy();
  });

  it("stops at the first parent already shown when parents form a cycle", async () => {
    await renderThing(noteA.uri, (node) => <PageHeader node={node} />);

    const parents = screen.getByRole("navigation", { name: "Parents" });
    expect(
      within(parents)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Note B"]);
  });

  it("draws no parents for a thing that names itself as its parent", async () => {
    await renderThing(selfNote.uri, (node) => <PageHeader node={node} />);

    expect(screen.queryByRole("navigation")).toBeNull();
    expect(
      screen.getByRole("heading", { level: 1, name: "Self note" }),
    ).toBeTruthy();
  });

  it("heads a thing with an empty label by its compact name", async () => {
    await renderThing(blankNote.uri, (node) => <PageHeader node={node} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "ex:blank" }),
    ).toBeTruthy();
  });

  it("draws only the heading and the category for a thing with no other slot", async () => {
    await renderThing(bareNote.uri, (node) => <PageHeader node={node} />);

    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("term")).toBeNull();
    expect(screen.getByRole("banner").textContent).toBe("Bare noteNote");
  });

  it("draws an override, given the thing's home route", async () => {
    const LinkedHeader = ({ home, ...props }: PageHeaderViewProps) => (
      <PageHeaderView {...props}>
        <p>Home: {home}</p>
      </PageHeaderView>
    );

    await renderThing(button.uri, (node) => <PageHeader node={node} />, {
      overrides: { "ds:Component": { header: LinkedHeader } },
    });

    expect(screen.getByText("Home: component")).toBeTruthy();
  });
});
