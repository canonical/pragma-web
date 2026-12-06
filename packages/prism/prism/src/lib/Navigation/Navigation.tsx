import { usePreferredShortcuts } from "@canonical/react-hooks";
import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { Link, useRouter, useRouterState } from "@canonical/router-react";
import { type ReactElement, useEffect, useMemo } from "react";
import { isShortcutKey, readCurrentLens, readLenses } from "../lens/index.js";
import type { NavigationProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-navigation";

/**
 * The list of a site's lenses, read from its route table: every route with
 * `meta.lens`, in the order the lenses state. The lens the current page
 * belongs to carries the mark at the leading edge: `aria-current="page"` on
 * its list page, and `"true"` on its other pages, which name it in
 * `meta.lensOf`.
 *
 * A lens's shortcut opens it on a single key press, unless the reader has
 * turned shortcuts off in their preferences. The key is shown either way:
 * the preference lives in the browser, so the server cannot draw it.
 */
export default function Navigation({
  className,
  "aria-label": ariaLabel = "Lenses",
}: NavigationProps): ReactElement {
  const router = useRouter<RouteMap, AnyRoute | undefined>();
  const matchedName = useRouterState<RouteMap, AnyRoute | undefined, string>(
    ({ match }) => (match?.kind === "route" ? match.name : ""),
  );
  const lenses = useMemo(
    () => readLenses(router.routes, (name) => router.buildPath(name)),
    [router],
  );
  const current = readCurrentLens(router.routes, matchedName || undefined);
  const { value: shortcuts } = usePreferredShortcuts();
  const shortcutsOn = shortcuts !== "off";

  useEffect(() => {
    if (!shortcutsOn) return;

    const onKeyDown = (event: KeyboardEvent): void => {
      if (!isShortcutKey(event)) return;

      const lens = lenses.find(({ shortcut }) => shortcut === event.key);
      if (!lens) return;

      event.preventDefault();
      router.navigate(lens.name);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router, lenses, shortcutsOn]);

  return (
    <nav
      aria-label={ariaLabel}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <ul className={`${componentCssClassName}-list`}>
        {lenses.map(({ name, label, icon, shortcut }) => (
          <li key={name}>
            <Link
              aria-current={
                name !== current
                  ? undefined
                  : name === matchedName
                    ? "page"
                    : "true"
              }
              aria-keyshortcuts={shortcut}
              // The key reaches assistive technology through
              // aria-keyshortcuts; the name stays the label.
              aria-label={label}
              className={`${componentCssClassName}-link`}
              to={name}
            >
              {icon}
              <span className={`${componentCssClassName}-label`}>{label}</span>
              {shortcut === undefined ? null : (
                <kbd className={`${componentCssClassName}-shortcut`}>
                  {shortcut}
                </kbd>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
