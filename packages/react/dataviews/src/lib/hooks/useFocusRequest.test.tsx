/**
 * Focus goes where a machine asks once its state is drawn: into a control, a
 * text field or past the part, and nowhere for a reader who left.
 */

import type { FocusTarget } from "@canonical/dataviews-core/bindings";
import { act, render, screen } from "@testing-library/react";
import { type ReactElement, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import useFocusRequest from "./useFocusRequest.js";

/** A machine holding only a request, which a test makes. */
const createAsker = () => {
  let state: { readonly focus: FocusTarget | null } = { focus: null };
  const listeners = new Set<() => void>();
  const ask = (focus: FocusTarget | null): void => {
    state = { focus };
    for (const listener of listeners) listener();
  };
  return {
    ask,
    machine: {
      state: {
        get: () => state,
        subscribe: (listener: () => void) => {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
      },
      focused: vi.fn(() => ask(null)),
    },
  };
};

const Part = ({
  machine,
  onlyIfLost,
}: {
  readonly machine: ReturnType<typeof createAsker>["machine"];
  readonly onlyIfLost: boolean | undefined;
}): ReactElement => {
  const part = useRef<HTMLElement>(null);
  useFocusRequest(part, machine, { onlyIfLost });
  return (
    <>
      <button type="button">Before</button>
      <section ref={part} data-control="panel" tabIndex={-1}>
        <button type="button" data-control={'a"b:up'} disabled>
          Up
        </button>
        <button type="button" data-control={'a"b:remove'}>
          Remove
        </button>
        <input
          aria-label="Entry"
          data-control="entry"
          defaultValue="ready"
          type="text"
        />
        <input aria-label="Choice" data-control="choice" type="checkbox" />
        <div data-control="heading">
          <span>No control</span>
          <a href="?sorted">Name</a>
        </div>
        <div data-control="bare">Nothing to focus</div>
      </section>
      <button type="button">After</button>
    </>
  );
};

const mount = (onlyIfLost?: boolean) => {
  const { ask, machine } = createAsker();
  render(<Part machine={machine} onlyIfLost={onlyIfLost} />);
  return {
    machine,
    ask: (focus: FocusTarget) => {
      act(() => {
        ask(focus);
      });
    },
  };
};

describe("useFocusRequest", () => {
  it("focuses the control asked for, and says the request was handled", () => {
    const { ask, machine } = mount();
    ask({ kind: "control", id: 'a"b:remove' });
    expect(screen.getByRole("button", { name: "Remove" })).toHaveFocus();
    expect(machine.focused).toHaveBeenCalledTimes(1);
  });

  it("takes the first that is there and enabled, the part's own id last", () => {
    const { ask } = mount();
    ask({ kind: "first", ids: ['a"b:up', "gone", 'a"b:remove', "panel"] });
    expect(screen.getByRole("button", { name: "Remove" })).toHaveFocus();
    ask({ kind: "first", ids: ["gone", "panel"] });
    expect(document.activeElement).toHaveAttribute("data-control", "panel");
  });

  it("goes on from the end of a text field, and keeps the caret of one in use", () => {
    const { ask } = mount();
    ask({ kind: "control", id: "entry" });
    const entry = screen.getByRole<HTMLInputElement>("textbox");
    expect(entry).toHaveFocus();
    expect(entry.selectionStart).toBe(5);
    entry.setSelectionRange(2, 2);
    ask({ kind: "control", id: "entry" });
    expect(entry.selectionStart).toBe(2);
    ask({ kind: "control", id: "choice" });
    expect(screen.getByRole("checkbox")).toHaveFocus();
  });

  it("takes the first control inside what carries the id, past what holds none", () => {
    const { ask } = mount();
    ask({ kind: "first", ids: ["bare", "heading"] });
    expect(screen.getByRole("link")).toHaveFocus();
  });

  it("leaves focus that a control still has, where only lost focus is asked for", () => {
    const { ask } = mount(true);
    const remove = screen.getByRole("button", { name: "Remove" });
    remove.focus();
    ask({ kind: "control", id: "entry" });
    expect(remove).toHaveFocus();
    remove.blur();
    ask({ kind: "control", id: "entry" });
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("leaves a reader who went elsewhere there", () => {
    const { ask, machine } = mount();
    const outside = screen.getByRole("button", { name: "After" });
    outside.focus();
    ask({ kind: "control", id: "entry" });
    expect(outside).toHaveFocus();
    expect(machine.focused).toHaveBeenCalledTimes(1);
  });

  it("goes past the part either way, or to the page with nothing there", () => {
    // jsdom lays nothing out: every element counts as laid out here.
    const layout = vi
      .spyOn(HTMLElement.prototype, "getClientRects")
      .mockReturnValue([{}] as unknown as DOMRectList);
    const { ask } = mount();
    const entry = screen.getByRole("textbox");
    entry.focus();
    ask({ kind: "beyond", direction: "forward" });
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    entry.focus();
    ask({ kind: "beyond", direction: "backward" });
    expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
    entry.focus();
    layout.mockReturnValue([] as unknown as DOMRectList);
    ask({ kind: "beyond", direction: "forward" });
    expect(document.body).toHaveFocus();
    ask({ kind: "beyond", direction: "forward" });
    expect(document.body).toHaveFocus();
    layout.mockRestore();
  });
});
