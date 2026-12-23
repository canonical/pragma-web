/**
 * Where focus is, told to a machine: each control it arrives on, its leaving
 * the part once, and nothing during a press until the press ends.
 */

import { installFakeClock } from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import useFocusReport from "./useFocusReport.js";
import useMergedRef from "./useMergedRef.js";

type Told = readonly [string, string?];

const Part = ({ told }: { readonly told: Told[] }): ReactElement => {
  const watch = useFocusReport({
    arrive: (id) => {
      told.push(["arrive", id]);
    },
    leave: () => {
      told.push(["leave"]);
    },
  });
  const attach = useMergedRef<HTMLDivElement>(watch);
  return (
    <>
      <div ref={attach}>
        <button type="button" data-control="one">
          One
        </button>
        <button type="button" data-control="two">
          Two
        </button>
        <button type="button">Unnamed</button>
      </div>
      <button type="button">Outside</button>
    </>
  );
};

const mount = () => {
  installFakeClock();
  const told: Told[] = [];
  const view = render(<Part told={told} />);
  const focus = (name: string): void => {
    act(() => {
      screen.getByRole("button", { name }).focus();
    });
  };
  return { focus, told, view };
};

const runTasks = (): void => {
  act(() => {
    vi.runAllTimers();
  });
};

describe("useFocusReport", () => {
  it("tells each control focus arrives on, and when it leaves the part", () => {
    const { focus, told } = mount();
    focus("One");
    focus("Two");
    focus("Unnamed");
    focus("Outside");
    expect(told).toEqual([["arrive", "one"], ["arrive", "two"], ["leave"]]);
  });

  it("looks a task later where focus went when it went nowhere", () => {
    const { focus, told } = mount();
    focus("One");
    // The window lost focus: the document keeps the control.
    fireEvent.blur(screen.getByRole("button", { name: "One" }));
    runTasks();
    expect(told).toEqual([
      ["arrive", "one"],
      ["arrive", "one"],
    ]);
    act(() => {
      screen.getByRole("button", { name: "One" }).blur();
    });
    runTasks();
    expect(told.at(-1)).toEqual(["leave"]);
  });

  it.each(["pointerUp", "pointerCancel", "contextMenu"] as const)(
    "waits for %s before telling what a press moved",
    (end) => {
      const { focus, told } = mount();
      focus("One");
      fireEvent.pointerDown(screen.getByRole("button", { name: "Two" }));
      focus("Two");
      expect(told).toEqual([["arrive", "one"]]);
      fireEvent[end](document);
      runTasks();
      expect(told).toEqual([
        ["arrive", "one"],
        ["arrive", "two"],
      ]);
      fireEvent.pointerDown(screen.getByRole("button", { name: "Two" }));
      focus("Outside");
      expect(told).toHaveLength(2);
      fireEvent[end](document);
      runTasks();
      expect(told.at(-1)).toEqual(["leave"]);
    },
  );

  it("tells nothing once the part is gone", () => {
    const { focus, told, view } = mount();
    focus("One");
    fireEvent.pointerDown(screen.getByRole("button", { name: "One" }));
    view.unmount();
    fireEvent.pointerUp(document);
    runTasks();
    expect(told).toEqual([["arrive", "one"]]);
  });
});
