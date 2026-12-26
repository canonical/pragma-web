import type { Attachment } from "svelte/attachments";
import { on } from "svelte/events";

/** What a form owns: a group of controls, or one of them. */
type Owned = HTMLElement & { readonly form: HTMLFormElement | null };

/**
 * Follow the reset of the form that holds a group of controls, or a control
 * alone, wherever that form is drawn and whenever it is given. One the
 * application prevents is not followed. A group put in a shadow root only
 * once drawn is the exception: it hears of a form it was drawn with, off the
 * page, and of no other.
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
    /** The task that follows each reset under way. */
    const waiting = new Map<Event, ReturnType<typeof setTimeout>>();
    const follow = (event: Event): void => {
      // One reset is heard twice where a tree was since put in the other.
      if (event.target !== group.form || waiting.has(event)) return;
      const task = setTimeout(() => {
        waiting.delete(event);
        if (!event.defaultPrevented) clear(group);
      });
      waiting.set(event, task);
    };
    // A group drawn in an element of its own is put on the page later: the
    // document hears of its form there, and in a shadow root that element does.
    const stops = [...new Set([group.ownerDocument, group.getRootNode()])].map(
      (tree) => on(tree, "reset", follow, { capture: true }),
    );
    return () => {
      for (const stop of stops) stop();
      for (const task of waiting.values()) clearTimeout(task);
    };
  };
}
