import type { IconName } from "@canonical/ds-assets";
import { act, render } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { square } from "../../../testing/fixtures.js";
import { Icon, UserIcon } from "../../component/Icon/index.js";
import IconProvider from "./Provider.js";

type HarnessProps = {
  /** The name of the first icon, which renders before the user icons. */
  lead?: IconName;
  /** How many user icons follow it. */
  users?: number;
};

/** A lead icon followed by user icons, inside a provider. */
const Harness = ({ lead = "user", users = 2 }: HarnessProps) => (
  <IconProvider>
    <Icon icon={lead} data-testid="lead">
      {square}
    </Icon>
    {Array.from({ length: users }, (_, index) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: the instances are identical
      <UserIcon key={index} data-testid={`user-${index}`} />
    ))}
  </IconProvider>
);

/** Finds the symbol ids stamped in the container, in document order. */
const findSymbolIds = (container: HTMLElement) =>
  [...container.querySelectorAll("symbol")].map(({ id }) => id);

/** Finds the icon with the given test id. */
const findIcon = (container: HTMLElement, testId: string) => {
  const svg = container.querySelector(`[data-testid="${testId}"]`);
  if (!svg) throw new Error(`${testId} not rendered`);
  return svg;
};

describe("IconProvider", () => {
  it("stamps each icon once and references it from every instance", () => {
    const { container } = render(<Harness />);
    expect(findSymbolIds(container)).toEqual(["ds-icon-user"]);
    expect(findIcon(container, "lead").querySelector("symbol")).not.toBeNull();
    for (const testId of ["lead", "user-0", "user-1"]) {
      expect(findIcon(container, testId).querySelector("use")).toHaveAttribute(
        "href",
        "#ds-icon-user",
      );
    }
  });

  it("hands the symbol to the next instance when the leader changes icon", () => {
    const { container, rerender } = render(<Harness />);
    rerender(<Harness lead="search" />);
    expect(findSymbolIds(container)).toEqual([
      "ds-icon-search",
      "ds-icon-user",
    ]);
    expect(
      findIcon(container, "user-0").querySelector("symbol"),
    ).not.toBeNull();
    expect(findIcon(container, "lead").querySelector("use")).toHaveAttribute(
      "href",
      "#ds-icon-search",
    );
  });

  it("drops an icon's symbol when its last instance unmounts", () => {
    const { container, rerender } = render(<Harness lead="search" />);
    expect(findSymbolIds(container)).toEqual([
      "ds-icon-search",
      "ds-icon-user",
    ]);
    rerender(<Harness lead="search" users={0} />);
    expect(findSymbolIds(container)).toEqual(["ds-icon-search"]);
  });

  it("keeps one symbol per icon under strict mode", () => {
    const { container } = render(
      <StrictMode>
        <Harness users={3} />
      </StrictMode>,
    );
    expect(findSymbolIds(container)).toEqual(["ds-icon-user"]);
  });

  it("hydrates the server markup without a mismatch", async () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(<Harness users={3} />);
    document.body.append(container);
    const onRecoverableError = vi.fn();
    const root = await act(async () =>
      hydrateRoot(container, <Harness users={3} />, { onRecoverableError }),
    );
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(findSymbolIds(container)).toEqual(["ds-icon-user"]);
    expect(findIcon(container, "lead").querySelector("symbol")).not.toBeNull();
    act(() => root.unmount());
    container.remove();
  });
});
