import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { FocusTarget } from "@canonical/dataviews-core/bindings";
import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import { on } from "svelte/events";
import readChannel from "../reactivity/readChannel.js";
import { findTabbableBeyond, listTabbable } from "./findTabbable.js";

/** The side of a machine that knows about focus. */
type FocusMachine = {
  readonly state: ReadonlyChannel<{ readonly focus: FocusTarget | null }>;
  readonly focused: () => void;
  readonly arrive?: (controlId: string) => void;
  readonly leave?: () => void;
};

type FollowFocusOptions = {
  /** Leave focus that is still in the part where it is. */
  readonly onlyIfLost?: boolean;
};

/** Whether focus is on nothing a reader could act on. */
const isFocusLost = (): boolean =>
  document.activeElement === null || document.activeElement === document.body;

/** What takes focus for an id: the control, or the first one it holds. */
const findControl = (
  part: HTMLElement,
  id: string,
): HTMLElement | undefined => {
  // Compared by value: an id made from a field's name holds any character.
  const named = [
    part,
    ...part.querySelectorAll<HTMLElement>("[data-control]"),
  ].find((element) => element.dataset["control"] === id);
  if (named === undefined || named.matches(":disabled")) return undefined;
  return named.tabIndex >= 0 || named.hasAttribute("tabindex")
    ? named
    : listTabbable(named)[0];
};

const moveFocus = (part: HTMLElement, target: FocusTarget): void => {
  if (target.kind === "beyond") {
    const beyond = findTabbableBeyond(part, target.direction);
    if (beyond) beyond.focus();
    else part.querySelector<HTMLElement>(":focus")?.blur();
    return;
  }
  for (const id of target.kind === "control" ? [target.id] : target.ids) {
    const control = findControl(part, id);
    if (control === undefined) continue;
    if (control === document.activeElement) return;
    control.focus();
    if (control instanceof HTMLInputElement && control.selectionEnd !== null) {
      control.setSelectionRange(control.value.length, control.value.length);
    }
    return;
  }
};

/**
 * Keep a part's focus with its machine: move it where the machine asks, once
 * its state is drawn, and tell the machine which `data-control` has it. A
 * reader who went elsewhere stays there.
 *
 * @example `<div {@attach followFocus(() => bar.machine)}>`
 */
export default function followFocus(
  getMachine: () => FocusMachine,
  { onlyIfLost = false }: FollowFocusOptions = {},
): Attachment<HTMLElement> {
  return (part) => {
    let isPressing = false;
    const report = (): void => {
      if (isPressing || !part.isConnected) return;
      const { activeElement } = document;
      if (!part.contains(activeElement)) {
        getMachine().leave?.();
        return;
      }
      const id =
        activeElement?.closest<HTMLElement>("[data-control]")?.dataset[
          "control"
        ];
      if (id !== undefined) getMachine().arrive?.(id);
    };
    const stops = [
      on(part, "focusin", report),
      on(part, "focusout", ({ relatedTarget }) => {
        // Focus that goes nowhere may be the window's, or a moved control's
        // that takes it back: read where it is a task later.
        if (relatedTarget === null) setTimeout(report);
        else if (!isPressing && !part.contains(relatedTarget as Node)) {
          getMachine().leave?.();
        }
      }),
      // Told once the press ended: the machine could otherwise take the
      // pressed control from under the pointer.
      on(
        part,
        "pointerdown",
        () => {
          isPressing = true;
          const press = new AbortController();
          const end = (): void => {
            press.abort();
            setTimeout(() => {
              isPressing = false;
              report();
            });
          };
          const { signal } = press;
          document.addEventListener("pointerup", end, { signal });
          document.addEventListener("pointercancel", end, { signal });
        },
        { capture: true },
      ),
    ];
    // Moves focus where the machine asks, after the state that asks is
    // drawn, so the control it names is there.
    $effect(() => {
      const machine = getMachine();
      const { focus } = readChannel(machine.state);
      if (focus === null) return;
      untrack(() => {
        const isHere = !onlyIfLost && part.contains(document.activeElement);
        if (isHere || isFocusLost()) moveFocus(part, focus);
        machine.focused();
      });
    });
    return () => {
      for (const stop of stops) stop();
    };
  };
}
