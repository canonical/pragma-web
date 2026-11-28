import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import Harness from "./IconProviderTestHarness.fixtures.svelte";

/** The symbol ids stamped in the container, in document order. */
const symbolIds = (container: HTMLElement) =>
  [...container.querySelectorAll("symbol")].map(({ id }) => id);

/** The icon with the given test id. */
const iconOf = (container: HTMLElement, testId: string) => {
  const svg = container.querySelector(`[data-testid="${testId}"]`);
  if (!svg) throw new Error(`${testId} not rendered`);
  return svg;
};

describe("IconProvider component", () => {
  it("stamps each icon once and references it from every instance", async () => {
    const { container } = await render(Harness);
    expect(symbolIds(container)).toEqual(["ds-icon-user"]);
    expect(iconOf(container, "lead").querySelector("symbol")).not.toBeNull();
    for (const testId of ["lead", "user-0", "user-1"]) {
      expect(iconOf(container, testId).querySelector("use")).toHaveAttribute(
        "href",
        "#ds-icon-user",
      );
    }
  });

  it("draws every instance from the shared symbol", async () => {
    const { container } = await render(Harness);
    const box = iconOf(container, "user-1").querySelector("use")?.getBBox();
    expect(box?.width).toBeGreaterThan(0);
  });

  it("hands the symbol to the next instance when the leader changes icon", async () => {
    const { container, rerender } = await render(Harness);
    await rerender({ lead: "search" });
    expect(symbolIds(container)).toEqual(["ds-icon-search", "ds-icon-user"]);
    expect(iconOf(container, "user-0").querySelector("symbol")).not.toBeNull();
    expect(iconOf(container, "lead").querySelector("use")).toHaveAttribute(
      "href",
      "#ds-icon-search",
    );
  });

  it("drops an icon's symbol when its last instance unmounts", async () => {
    const { container, rerender } = await render(Harness, { lead: "search" });
    expect(symbolIds(container)).toEqual(["ds-icon-search", "ds-icon-user"]);
    await rerender({ users: 0 });
    expect(symbolIds(container)).toEqual(["ds-icon-search"]);
  });
});
