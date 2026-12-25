import type { Attachment } from "svelte/attachments";
import { on } from "svelte/events";

/** What a form owns: a group of controls, or one of them. */
type Owned = HTMLElement & { readonly form: HTMLFormElement | null };

/**
 * Follow the reset of the form that holds a group of controls, or a control
 * alone, wherever that form is drawn and whenever it is given. One the
 * application prevents is not followed.
 *
 * The event is heard on its way down to the form, so an application that
 * stops it there hides nothing; and in the group's own tree, since none
 * leaves a shadow root. Whether it is prevented is known only once it has run
 * its course, and a press lets what is queued run between two listeners: what
 * follows it waits for a task of its own, with the controls emptied by then.
 *
 * @param clear - Has the state stand as the emptied controls show it; handed
 * the group.
 * @returns The attachment of the group.
 */
export default function followReset<TGroup extends Owned>(
  clear: (group: TGroup) => void,
): Attachment<TGroup> {
  return (group) => {
    const waiting = new Set<ReturnType<typeof setTimeout>>();
    const follow = (event: Event): void => {
      if (event.target !== group.form) return;
      // Heard twice where one tree was since put in the other: once counts.
      if (event.currentTarget !== group.getRootNode()) return;
      const task = setTimeout(() => {
        waiting.delete(task);
        if (!event.defaultPrevented) clear(group);
      });
      waiting.add(task);
    };
    // A group drawn in an element of its own is put in the document later.
    const stops = [...new Set([group.ownerDocument, group.getRootNode()])].map(
      (tree) => on(tree, "reset", follow, { capture: true }),
    );
    return () => {
      for (const stop of stops) stop();
      for (const task of waiting) clearTimeout(task);
    };
  };
}
