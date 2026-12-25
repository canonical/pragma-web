import type { Attachment } from "svelte/attachments";
import { on } from "svelte/events";

/**
 * Follow the reset of the form that holds a group of controls, wherever that
 * form is drawn. One the application prevents is not followed.
 *
 * @param clear - Has the state stand as the emptied controls show it; handed
 * the group.
 * @returns The attachment of the group.
 */
export default function followReset(
  clear: (group: HTMLFieldSetElement) => void,
): Attachment<HTMLFieldSetElement> {
  return (group) =>
    on(group.ownerDocument, "reset", (event) => {
      if (event.target === group.form && !event.defaultPrevented) clear(group);
    });
}
