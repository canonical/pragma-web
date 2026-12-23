import { createAnnouncer } from "@canonical/dataviews-core/bindings";
import {
  Fragment,
  memo,
  type ReactElement,
  type ReactNode,
  useImperativeHandle,
  useLayoutEffect,
  useState,
} from "react";
import { useDataViewsValue } from "../../hooks/index.js";
import type { AnnouncerProps } from "./types.js";
import "@canonical/styles-dataviews/common/Announcer/styles.css";

const componentCssClassName = "ds data-views-announcer";

/**
 * One root's announcer: a polite live region, there before it speaks, drawing
 * nothing. It carries outcomes that have no place on screen to be read from —
 * a sort's new order, a column moved or hidden, a refusal no control shows —
 * and never what a status region already says in its own place.
 *
 * Messages said in the same moment are spoken as one announcement: the first
 * starts a short wait, and everything said before it ends is added to the
 * region together, as one new node. Within that moment the same words are
 * said once — the same string, that is; a message carrying elements is kept
 * as often as it is said, since two of those cannot be compared by what they
 * read as — and a message under a topic replaces what stood under it. Every
 * announcement is a new node, and a live region reads the nodes added to it,
 * so the same words said in two moments are read twice without altering
 * them. Each node leaves the region a while after it was spoken, which a
 * reader does not hear.
 *
 * Atomic, it is a status region that holds only the latest announcement,
 * read whole each time it changes, for a modal dialog, where the page's
 * region behind it is inert.
 *
 * What is said, joined and cleared is the core's announcer; the region reads
 * it itself, so speaking renders the region and nothing of the root.
 * Unmounting drops what is waiting and what is shown.
 *
 * @implements ds:apps.subcomponent.data_views-announcer
 *
 * @note Impure: observes the announcer, whose timers end on unmount.
 */
const Announcer = ({
  ref,
  atomic = false,
  className,
  ...rest
}: AnnouncerProps): ReactElement => {
  const [announcer] = useState(() =>
    createAnnouncer<ReactNode>({ latestOnly: atomic }),
  );
  const { announce } = announcer;
  const said = useDataViewsValue(announcer.state);
  // In a layout effect, as the handle is: what a part says as it mounts is
  // heard.
  useLayoutEffect(() => announcer.observe(), [announcer]);
  useImperativeHandle(ref, () => ({ announce }), [announce]);

  return (
    <div
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...(atomic
        ? { role: "status", "aria-atomic": "true" }
        : { "aria-live": "polite", "aria-relevant": "additions" })}
    >
      {said.map(({ id, words }) => (
        <p key={id}>
          {words.map((message, at) => (
            // Positional: an announcement's messages never move once spoken.
            // biome-ignore lint/suspicious/noArrayIndexKey: an announcement is never reordered
            <Fragment key={at}>
              {at === 0 ? null : " "}
              {message}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
};

export default memo(Announcer);
