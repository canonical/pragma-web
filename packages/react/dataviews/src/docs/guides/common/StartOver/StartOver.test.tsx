import { createRequestNavigation } from "@canonical/dataviews-core";
import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import StartOver from "./StartOver.js";

describe("StartOver", () => {
  it("is a link to where the reset lands until scripts run", () => {
    const { provider } = createMachineProvider({
      navigation: createRequestNavigation({
        url: "https://example.test/machines?status=failed&page=1&size=50",
      }),
    });
    expect(renderToString(<StartOver store={provider.store} />)).toBe(
      '<a href="/machines?page=1&amp;size=50">Start over</a>',
    );
  });

  it("resets the collection, and keeps the focus with nothing left to reset", () => {
    const { provider } = createMachineProvider();
    render(<StartOver store={provider.store} />);
    const button = screen.getByRole("button", { name: "Start over" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    act(() => {
      provider.store.query.setSearch("alpha");
    });
    expect(button).toHaveAttribute("aria-disabled", "false");
    button.focus();
    fireEvent.click(button);
    expect(provider.store.query.state.get().slice.search).toBeNull();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveFocus();
  });
});
