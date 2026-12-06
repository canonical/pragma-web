import { useRoute } from "@canonical/router-react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { bareNote, button, GraphSite } from "../../testing/graph/index.js";
import { lenses } from "../../testing/siteRoutes.js";
import CommandPalette from "./CommandPalette.js";

let currentPath = "";

function Location() {
  currentPath = useRoute().pathname;

  return null;
}

function renderPalette() {
  render(
    <GraphSite>
      <CommandPalette
        graph
        items={lenses as never}
        search={"search" as never}
      />
      <Location />
    </GraphSite>,
  );
  fireEvent.click(screen.getByRole("link", { name: "Search" }));

  return screen.getByRole("combobox");
}

describe("CommandPalette, finding things in the graph", () => {
  it("lists the things found after the lenses, each as a row", async () => {
    const combobox = renderPalette();
    fireEvent.change(combobox, { target: { value: "co" } });

    const options = await screen.findAllByRole("option", { hidden: true });
    await waitFor(() => {
      expect(
        screen.getAllByRole("option", { hidden: true }).length,
      ).toBeGreaterThan(2);
    });
    expect(options[0]?.textContent).toBe("Components");
    expect(
      screen
        .getAllByRole("option", { hidden: true })
        .map((option) => option.textContent),
    ).toContain("Text colour Token");
    expect(screen.getByRole("listbox", { hidden: true })).toHaveAccessibleName(
      "Results",
    );
    expect(combobox.getAttribute("aria-expanded")).toBe("true");
  });

  it("opens the chosen thing's page with the arrow keys and Enter", async () => {
    const combobox = renderPalette();
    fireEvent.change(combobox, { target: { value: "button" } });

    const option = await screen.findByRole("option", {
      name: "Button Component Documented",
      hidden: true,
    });
    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    expect(combobox.getAttribute("aria-activedescendant")).toBe(option.id);
    expect(option.querySelector("a")).toBeNull();

    fireEvent.submit(combobox);
    await waitFor(() => {
      expect(currentPath).toBe(`/components/${encodeURIComponent(button.uri)}`);
    });
    expect(document.querySelector("dialog")?.open).toBe(false);
  });

  it("forgets an option the list no longer holds", async () => {
    const combobox = renderPalette();
    fireEvent.change(combobox, { target: { value: "button" } });
    await screen.findByRole("option", {
      name: "Button icon Subcomponent Draft",
      hidden: true,
    });
    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    fireEvent.keyDown(combobox, { key: "ArrowDown" });

    fireEvent.change(combobox, { target: { value: "button icon" } });
    await waitFor(() => {
      expect(screen.getAllByRole("option", { hidden: true })).toHaveLength(1);
    });
    expect(combobox.hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("sends Enter on a thing with no page to the search page", async () => {
    const combobox = renderPalette();
    fireEvent.change(combobox, { target: { value: "bare" } });
    await screen.findByRole("option", { name: "Bare note Note", hidden: true });
    fireEvent.keyDown(combobox, { key: "ArrowDown" });

    fireEvent.submit(combobox);
    await waitFor(() => {
      expect(currentPath).toBe("/search");
    });
  });

  it("lists a thing with no page but does not open it", async () => {
    const combobox = renderPalette();
    fireEvent.change(combobox, { target: { value: "bare" } });

    const option = await screen.findByRole("option", {
      name: `${bareNote._meta.slots.label} Note`,
      hidden: true,
    });
    expect(option.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(option);
    expect(document.querySelector("dialog")?.open).toBe(true);
  });
});
