import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ShellToolbar from "./ShellToolbar.js";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const props = {
  baseline: false,
  onBaselineChange: () => undefined,
  tier: "site",
  onTierChange: () => undefined,
} as const;

describe("ShellToolbar", () => {
  it("server-renders each trigger with its value, and checks it after hydration", async () => {
    const toolbar = (
      <ShellToolbar
        {...props}
        variant="b"
        variants={[
          { id: "a", label: "First", search: {} },
          { id: "b", label: "Second", search: {} },
        ]}
      />
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(toolbar);
    document.body.append(container);
    const triggers = [
      ...container.querySelectorAll(".shell-toolbar-menu > .trigger"),
    ];
    expect(triggers.map((button) => button.textContent)).toEqual([
      "Theme: System",
      "Context: Sites",
      "Version: Second",
    ]);
    for (const button of triggers) {
      expect(button).toHaveAttribute("aria-haspopup", "menu");
      expect(button).toHaveAttribute("aria-expanded", "false");
    }
    expect(container.querySelector('[role="menuitem"]')).toBeNull();

    const onRecoverableError = vi.fn();
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, toolbar, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    const checked = screen
      .getAllByRole("menuitem", { hidden: true })
      .filter((item) => item.querySelector('[data-checked="true"]'))
      .map((item) => item.textContent);
    expect(checked).toEqual([
      "System, selected",
      "Sites, selected",
      "Second, selected",
    ]);

    await act(async () => root?.unmount());
    container.remove();
  });

  it("opens, moves and chooses with the keyboard, then returns focus", async () => {
    const onTierChange = vi.fn();
    render(<ShellToolbar {...props} onTierChange={onTierChange} />);
    const context = screen.getByRole("button", { name: "Context: Sites" });
    context.focus();

    await act(async () => {
      fireEvent.keyDown(context, { key: "ArrowDown" });
    });
    expect(context).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu", { name: "Context" });
    const [sites, documentation] = screen.getAllByRole("menuitem");
    await waitFor(() => expect(sites).toHaveFocus());
    expect(menu).toContainElement(sites ?? null);

    await act(async () => {
      fireEvent.keyDown(sites as HTMLElement, { key: "ArrowDown" });
    });
    await waitFor(() => expect(documentation).toHaveFocus());

    await act(async () => {
      fireEvent.keyDown(documentation as HTMLElement, { key: "Enter" });
    });
    expect(onTierChange).toHaveBeenCalledExactlyOnceWith("docs");
    expect(context).toHaveAttribute("aria-expanded", "false");
    expect(context).toHaveFocus();
  });

  it("closes on Escape without choosing, and returns focus", async () => {
    const onTierChange = vi.fn();
    render(<ShellToolbar {...props} onTierChange={onTierChange} />);
    const theme = screen.getByRole("button", { name: "Theme: System" });
    theme.focus();

    await act(async () => {
      fireEvent.keyDown(theme, { key: " " });
    });
    expect(theme).toHaveAttribute("aria-expanded", "true");
    const [first] = screen.getAllByRole("menuitem");
    await waitFor(() => expect(first).toHaveFocus());

    await act(async () => {
      fireEvent.keyDown(first as HTMLElement, { key: "Escape" });
    });
    expect(theme).toHaveAttribute("aria-expanded", "false");
    expect(theme).toHaveFocus();
    expect(onTierChange).not.toHaveBeenCalled();
  });
});
