import { useRoute } from "@canonical/router-react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { Environment } from "relay-runtime";
import { describe, expect, it } from "vitest";
import {
  bareNote,
  button,
  createTestEnvironment,
  GraphSite,
} from "../../testing/graph/index.js";
import { lenses } from "../../testing/siteRoutes.js";
import CommandPalette from "./CommandPalette.js";

let currentPath = "";

function Location() {
  currentPath = useRoute().pathname;

  return null;
}

function renderPalette(environment?: Environment) {
  render(
    <GraphSite environment={environment}>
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

  it("forgets the active option when a later answer no longer holds it", async () => {
    let release = (): void => {};
    const environment = createTestEnvironment({
      hold: (variables) =>
        variables.text === "button icon"
          ? new Promise<void>((resolve) => {
              release = () => resolve();
            })
          : Promise.resolve(),
    });
    const combobox = renderPalette(environment);
    fireEvent.change(combobox, { target: { value: "button" } });
    const second = await screen.findByRole("option", {
      name: "Button icon Subcomponent Draft",
      hidden: true,
    });

    // The next answer is held, so the list still shows the last one, and
    // the arrow keys reach its second thing.
    fireEvent.change(combobox, { target: { value: "button icon" } });
    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    expect(combobox.getAttribute("aria-activedescendant")).toBe(second.id);

    // The answer arrives with one thing: the second option is gone, and
    // Enter sends the query to the search page.
    await act(async () => release());
    await waitFor(() => {
      expect(screen.getAllByRole("option", { hidden: true })).toHaveLength(1);
    });
    expect(combobox.hasAttribute("aria-activedescendant")).toBe(false);

    fireEvent.submit(combobox);
    await waitFor(() => {
      expect(currentPath).toBe("/search");
    });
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
