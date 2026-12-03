import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { installPopoverStandIn } from "../../../../../../testing/index.js";
import type { UseSuggestionsResult } from "./hooks/index.js";
import SuggestionsEngine from "./SuggestionsEngine.js";
import type { SuggestionsEngineProps } from "./types.js";

let uninstall: () => void;
beforeAll(() => {
  uninstall = installPopoverStandIn();
});
afterAll(() => uninstall());

const OPTIONS = [{ id: "status", label: "status" }];

/** The engine in a root holding an entry, as QueryInput places it. */
const setup = (focused: "own" | "chip" | "none") => {
  const rootRef = createRef<HTMLDivElement>();
  const entryRef = createRef<HTMLInputElement>();
  const onReady = vi.fn<(suggestions: UseSuggestionsResult | null) => void>();
  const props: Omit<SuggestionsEngineProps, "rootRef" | "entryRef"> = {
    options: OPTIONS,
    value: "",
    baseId: "q",
    label: "Filter machines",
    loading: false,
    disabled: false,
    onReady,
  };
  const { rerender, unmount } = render(
    <div ref={rootRef}>
      <input aria-label="own" ref={entryRef} />
      <input aria-label="chip" />
    </div>,
  );
  if (focused !== "none") act(() => screen.getByLabelText(focused).focus());
  rerender(
    <div ref={rootRef}>
      <input aria-label="own" ref={entryRef} />
      <input aria-label="chip" />
      <SuggestionsEngine {...props} rootRef={rootRef} entryRef={entryRef} />
    </div>,
  );
  return Object.assign(onReady, { unmount });
};

describe("SuggestionsEngine", () => {
  it("draws the list and reports the combobox, focus unclaimed", () => {
    const onReady = setup("none");
    expect(
      screen.getByRole("listbox", { hidden: true, name: "Filter machines" }),
    ).toBeInTheDocument();
    expect(onReady.mock.lastCall?.[0]?.hasFocus).toBe(false);
  });

  it("takes over the own entry that has focus as it loads", () => {
    const onReady = setup("own");
    expect(onReady.mock.lastCall?.[0]?.hasFocus).toBe(true);
    expect(onReady.mock.lastCall?.[0]?.isOpen).toBe(true);
  });

  it("takes over a chip's entry that has focus as it loads", () => {
    const onReady = setup("chip");
    const props = onReady.mock.lastCall?.[0]?.getEntryProps("chip", {});
    expect(props?.["aria-expanded"]).toBe(true);
  });

  it("tells QueryInput the combobox is gone as it unmounts", () => {
    const onReady = setup("none");
    onReady.unmount();
    expect(onReady).toHaveBeenLastCalledWith(null);
  });
});
