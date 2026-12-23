import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { FocusTarget } from "@canonical/dataviews-core/bindings";
import {
  type FocusListener,
  type MoveFocusOptions,
  moveFocus,
  type WatchFocusOptions,
  watchFocus,
} from "@canonical/dataviews-core/focus";
import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import readChannel from "../reactivity/readChannel.js";

type FocusAsker = {
  readonly state: ReadonlyChannel<{ readonly focus: FocusTarget | null }>;
  readonly focused: () => void;
};

/** Move a part's focus where its machine asks, once what asks is drawn. */
export const serveFocus =
  (
    getMachine: () => FocusAsker,
    options?: () => MoveFocusOptions,
  ): Attachment<HTMLElement> =>
  (part) => {
    $effect(() => {
      const machine = getMachine();
      const { focus } = readChannel(machine.state);
      if (focus === null) return;
      untrack(() => {
        moveFocus(part, focus, options?.());
        machine.focused();
      });
    });
  };

/** Tell a machine which control of a part has the focus. */
export const reportFocus =
  (
    getMachine: () => FocusListener,
    options?: WatchFocusOptions,
  ): Attachment<HTMLElement> =>
  (part) =>
    watchFocus(part, getMachine(), options);
