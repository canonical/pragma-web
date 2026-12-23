import { act, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import FilterAction from "./FilterAction.js";

const ACTION = { id: "cpu:clear", label: "Clear cpu", href: "/m?q=a" };

describe("FilterAction", () => {
  it("is a button that runs with its id once scripts run", () => {
    const onChoose = vi.fn();
    render(
      <FilterAction action={ACTION} onChoose={onChoose} className="clear" />,
    );
    const button = screen.getByRole("button", { name: "Clear cpu" });
    expect(button).toHaveClass("clear");
    expect(button).toHaveAttribute("data-control", "cpu:clear");
    fireEvent.click(button);
    expect(onChoose).toHaveBeenCalledExactlyOnceWith("cpu:clear");
  });

  it("is a link before, and nothing where it leads nowhere", () => {
    const draw = (href: string | null) =>
      renderToString(
        <FilterAction
          action={{ ...ACTION, href }}
          onChoose={vi.fn()}
          className="clear"
        />,
      );
    expect(draw("/m?q=a")).toBe('<a class="clear" href="/m?q=a">Clear cpu</a>');
    expect(draw(null)).toBe("");
  });

  it("hands a focused link's focus to its button once scripts take over", async () => {
    const tree = (
      <FilterAction action={ACTION} onChoose={vi.fn()} className="clear" />
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(tree);
    document.body.append(container);
    screen.getByRole("link").focus();
    const root = await act(async () => hydrateRoot(container, tree));
    expect(screen.getByRole("button")).toHaveFocus();
    act(() => root.unmount());
    container.remove();
  });
});
