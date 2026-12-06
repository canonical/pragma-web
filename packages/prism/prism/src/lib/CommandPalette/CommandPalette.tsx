import { usePreferredShortcuts } from "@canonical/react-hooks";
import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { useRouter } from "@canonical/router-react";
import {
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  isShortcutKey,
  type LensEntry,
  PALETTE_KEY,
  readLenses,
} from "../lens/index.js";
import { SearchBoundary } from "../SearchBoundary/index.js";
import { filterLenses, searchVariables } from "../search/index.js";
import ThingOptions from "./ThingOptions.js";
import type { CommandPaletteProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-command-palette";

const OPEN_KEY = PALETTE_KEY;

/**
 * The ids the combobox points at. A page has one palette, and the server
 * renders the whole document while the browser hydrates only its root, so
 * an id from `useId` would differ between the two: these are fixed.
 */
const id = componentCssClassName;

/**
 * A link to the search page that, with scripts, opens a native modal
 * `<dialog>` instead: one combobox whose list holds the lenses matching what
 * the reader types. Arrow keys move through the list, Enter opens the chosen
 * lens, or the search page when none is chosen, and Escape closes the
 * dialog, returning focus to the link. `/` opens it from anywhere, unless
 * the reader has turned shortcuts off.
 *
 * With `graph`, the list also holds the things the graph's `search` field
 * finds, as a second group after the lenses, each drawn as a `Row`;
 * choosing one opens its page. A failed search lists no things.
 */
export default function CommandPalette({
  search,
  className,
  graph = false,
}: CommandPaletteProps): ReactElement {
  const router = useRouter<RouteMap, AnyRoute | undefined>();
  const lenses = useMemo(
    () => readLenses(router.routes, (name) => router.buildPath(name)),
    [router],
  );
  const searchHref = router.buildPath(search);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLAnchorElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [thingCount, setThingCount] = useState(0);
  // How each listed thing is opened, by its position in the list: a thing's
  // option registers it, and one with no page registers none.
  const thingChoices = useRef(new Map<number, () => void>());
  const results = filterLenses(lenses, query);
  // The things are looked for a beat behind the typing: while an answer is
  // on its way, the list keeps the last one and the field stays responsive.
  const deferredQuery = useDeferredValue(query);
  const variables = graph ? searchVariables(deferredQuery) : undefined;
  const optionCount = results.length + (variables ? thingCount : 0);
  // The list can shrink under the arrow keys when a slower answer arrives,
  // so the active option is read within it.
  const current = active < optionCount ? active : -1;

  // Once the option the arrow keys reached is gone, nothing is active: the
  // next ArrowDown starts from the top of the list as it is now.
  useEffect(() => {
    if (active !== current) setActive(current);
  }, [active, current]);
  const listId = `${id}-list`;
  const optionId = (index: number): string => `${id}-option-${index}`;
  const { value: shortcuts } = usePreferredShortcuts();
  const shortcutsOn = shortcuts !== "off";

  const open = useCallback((): void => {
    // The element to give focus back to: the one that had it, unless
    // nothing did; a click on the link leaves the focus on the link.
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : null;
    setQuery("");
    setActive(-1);
    dialogRef.current?.showModal();
    inputRef.current?.focus();
  }, []);

  const close = (): void => {
    dialogRef.current?.close();
  };

  const choose = (lens: LensEntry): void => {
    close();
    router.navigate(lens.name);
  };

  const openThing = (home: string, uri: string): void => {
    close();
    // A home route's name is read from the route table at run time, so the
    // router's types cannot check it.
    (
      router.navigate as (
        name: string,
        options: { readonly params: Readonly<Record<string, string>> },
      ) => unknown
    )(home, { params: { uri } });
  };

  // Focus stays in the field, so the option the arrow keys reach is brought
  // into view by hand.
  useEffect(() => {
    if (current >= 0) {
      document
        .getElementById(optionId(current))
        ?.scrollIntoView?.({ block: "nearest" });
    }
  });

  useEffect(() => {
    if (!shortcutsOn) return;

    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== OPEN_KEY || !isShortcutKey(event)) return;
      if (dialogRef.current?.open) return;

      event.preventDefault();
      open();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [shortcutsOn, open]);

  const onTriggerClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.button !== 0) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    event.preventDefault();
    event.currentTarget.focus();
    open();
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, optionCount - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(Math.min(index, optionCount) - 1, -1));
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const lens = results[current];

    if (lens) {
      choose(lens);
      return;
    }

    // A thing with no page sends the query to the search page instead.
    const chooseThing = thingChoices.current.get(current);

    if (chooseThing) {
      chooseThing();
      return;
    }

    close();
    router.navigate(search, { search: query ? { q: query } : {} });
  };

  return (
    <>
      <a
        aria-keyshortcuts={OPEN_KEY}
        aria-label="Search"
        className={[`${componentCssClassName}-trigger`, className]
          .filter(Boolean)
          .join(" ")}
        href={searchHref}
        onClick={onTriggerClick}
        ref={triggerRef}
      >
        Search
        <kbd className={`${componentCssClassName}-shortcut`}>{OPEN_KEY}</kbd>
      </a>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the click is on the backdrop; the keyboard closes a modal dialog with Escape, natively */}
      <dialog
        aria-label="Search"
        className={componentCssClassName}
        onClick={(event) => {
          // A click on the backdrop lands on the dialog element itself.
          if (event.target === event.currentTarget) close();
        }}
        onClose={() => {
          setQuery("");
          setActive(-1);
          // Browsers return focus to where it was on their own; this keeps
          // it so where one does not: the element that had it when the
          // palette opened, or the link.
          (returnFocusRef.current ?? triggerRef.current)?.focus();
          returnFocusRef.current = null;
        }}
        ref={dialogRef}
      >
        <search>
          <form
            action={searchHref}
            className={`${componentCssClassName}-form`}
            method="get"
            onSubmit={onSubmit}
          >
            <input
              aria-activedescendant={
                current >= 0 ? optionId(current) : undefined
              }
              aria-autocomplete="list"
              aria-controls={listId}
              aria-expanded={optionCount > 0}
              aria-label="Search"
              autoComplete="off"
              className={`${componentCssClassName}-input`}
              name="q"
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(-1);
              }}
              onKeyDown={onInputKeyDown}
              ref={inputRef}
              role="combobox"
              type="text"
              value={query}
            />
            <div
              aria-label={graph ? "Results" : "Lenses"}
              className={`${componentCssClassName}-list`}
              id={listId}
              role="listbox"
            >
              {results.length > 0 ? (
                // biome-ignore lint/a11y/useSemanticElements: a group of options inside a listbox is a div with the group role; a fieldset groups form controls
                <div aria-label="Lenses" role="group">
                  {results.map((lens, index) => (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox owns the keyboard; an option is chosen with the arrow keys and Enter
                    <div
                      aria-selected={index === current}
                      className={`${componentCssClassName}-option`}
                      id={optionId(index)}
                      key={lens.name}
                      onClick={() => choose(lens)}
                      role="option"
                      tabIndex={-1}
                    >
                      {lens.label}
                    </div>
                  ))}
                </div>
              ) : null}
              {variables ? (
                // A failed search lists no things; the lenses still work.
                <SearchBoundary fallback={null} text={variables.text}>
                  {(attempt) => (
                    <Suspense fallback={null}>
                      <ThingOptions
                        active={current}
                        choices={thingChoices.current}
                        fetchKey={attempt}
                        onChoose={openThing}
                        onCount={setThingCount}
                        optionId={optionId}
                        start={results.length}
                        variables={variables}
                      />
                    </Suspense>
                  )}
                </SearchBoundary>
              ) : null}
            </div>
            <p aria-live="polite" className={`${componentCssClassName}-count`}>
              {optionCount === 1 ? "1 result" : `${optionCount} results`}
            </p>
          </form>
        </search>
      </dialog>
    </>
  );
}
