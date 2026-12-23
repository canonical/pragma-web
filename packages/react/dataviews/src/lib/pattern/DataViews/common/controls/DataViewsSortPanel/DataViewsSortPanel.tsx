import type { SortTerm } from "@canonical/dataviews-core";
import { createSortPanel } from "@canonical/dataviews-core/bindings";
import { Button } from "@canonical/react-ds-global";
import {
  type ReactElement,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
} from "react";
import {
  useDataViewsValue,
  useFocusReport,
  useFocusRequest,
  useIsHydrated,
  useMachine,
  useMergedRef,
} from "../../../../../hooks/index.js";
import { useDataViewsRoot } from "../../../hooks/index.js";
import type { DataViewsSortPanelProps } from "./types.js";

const componentCssClassName = "ds data-views-sort-panel";

/** The panel's machine takes no config: one identity for none. */
const NO_CONFIG = Object.freeze({});

/**
 * The collection's ordering as a list: each of the reader's terms in precedence
 * order, moved up, moved down or removed. Before scripts run, each change is a
 * link to the ordering it leads to, where the navigation adapter spells
 * addresses.
 *
 * With no term of the reader's, it says what orders the rows instead: the
 * source's own order, or nothing. A term whose column a table hides is still
 * listed, so its sort can be seen and changed here. The root announces the new
 * ordering, or why the source refused it.
 *
 * @note Impure: moves the focus in layout effects, as a term leaves or
 * scripts take over.
 *
 * `import { DataViewsSortPanel } from "@canonical/dataviews-react";`
 *
 * @implements ds:apps.subcomponent.data_views-sort_panel
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsSortPanel({
  label,
  className,
  ref,
  ...rest
}: DataViewsSortPanelProps): ReactElement {
  const scope = useDataViewsRoot("DataViewsSortPanel");
  const { messages, names } = scope;
  const controls = useMachine(createSortPanel, scope, NO_CONFIG);
  // The ordering alone: a result arriving re-renders no panel.
  const { stated, summary } = useDataViewsValue(controls.state);
  // Its buttons work only once scripts run: the server and the hydrating
  // render offer links instead.
  const hydrated = useIsHydrated();
  const baseId = useId();
  /** A term as the panel names it: by its field's label, with its direction. */
  const describe = ({ field, direction }: SortTerm): string =>
    messages.sortTerm({ name: names.readFieldLabel(field), direction });
  const root = useRef<HTMLElement | null>(null);
  const watchFocus = useFocusReport(controls);
  // The panel's own reference, merged with a caller's, so neither is dropped.
  const attachRoot = useCallback(
    (element: HTMLElement) => {
      root.current = element;
      const stop = watchFocus(element);
      return () => {
        stop();
        root.current = null;
      };
    },
    [watchFocus],
  );
  const attach = useMergedRef(attachRoot, { ref });
  useFocusRequest(root, controls);
  // The link a reader was on as scripts took over, by the control it names:
  // the button that replaces it takes that focus, or the reader who tabbed
  // to it before hydration is left on nothing.
  const handedFocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!hydrated) {
      handedFocus.current =
        root.current
          ?.querySelector("a[data-control]:focus")
          ?.getAttribute("data-control") ?? null;
      return;
    }
    const control = handedFocus.current;
    if (control === null) {
      return;
    }
    handedFocus.current = null;
    // Matched by value, not a selector built from a field name.
    root.current
      ?.querySelectorAll<HTMLElement>("button[data-control]")
      .forEach((button) => {
        if (button.dataset["control"] === control) {
          button.focus();
        }
      });
  }, [hydrated]);

  return (
    <section
      {...rest}
      ref={attach}
      data-control="panel"
      // The panel itself takes focus only when the last term leaves.
      tabIndex={-1}
      aria-label={label ?? messages.sortPanel}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {stated.length === 0 ? (
        <p>{summary}</p>
      ) : (
        <ol>
          {stated.map((term, at) => {
            const { field } = term;
            const termId = `${baseId}-${field}`;
            // Each control, the change it makes, and whether the term can
            // move that way.
            const actions = [
              {
                action: "up",
                text: messages.moveSortTermUp,
                change: { kind: "move", field, offset: -1 },
                isOffered: at > 0,
              },
              {
                action: "down",
                text: messages.moveSortTermDown,
                change: { kind: "move", field, offset: 1 },
                isOffered: at < stated.length - 1,
              },
              {
                action: "remove",
                text: messages.removeSortTerm,
                change: { kind: "remove", field },
                isOffered: true,
              },
            ] as const;
            return (
              // Keyed by field, so a moved term keeps its controls and the
              // focus on them.
              <li key={field}>
                <span id={termId}>{describe(term)}</span>
                {actions.map(({ action, text, change, isOffered }) => {
                  const control = `${field}:${action}`;
                  const removal = action === "remove" ? "remove" : undefined;
                  if (hydrated) {
                    return (
                      <Button
                        key={action}
                        type="button"
                        importance="tertiary"
                        className={removal}
                        data-field={field}
                        data-control={control}
                        aria-describedby={termId}
                        disabled={!isOffered}
                        onClick={() => {
                          controls.change(change);
                        }}
                      >
                        {text}
                      </Button>
                    );
                  }
                  // Where the ordering leads without scripts, from its first
                  // page; none where there is no location to lead to.
                  const destination = isOffered
                    ? controls.spellHref(change)
                    : null;
                  return destination === null ? null : (
                    <a
                      key={action}
                      href={destination}
                      className={removal}
                      data-control={control}
                      aria-describedby={termId}
                    >
                      {text}
                    </a>
                  );
                })}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
