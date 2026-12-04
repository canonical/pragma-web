import type React from "react";
import type { FooterItem, LeafFooterItem } from "../../types.js";
import { Button } from "../Item/common/Button/index.js";
import { Expandable } from "../Item/common/Expandable/index.js";
import { Item } from "../Item/index.js";
import type { FooterProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds side-navigation-footer";

type FooterRowProps = {
  item: LeafFooterItem;
  currentUrl?: string;
  LinkComponent: FooterProps["LinkComponent"];
  /** The row's tooltip: its label while the rail is collapsed. */
  tooltip?: string;
};

/**
 * One footer leaf row, dispatched by kind. The Footer is the one place a
 * navigation row may be a button: a link (`url` set, `control` not
 * `"button"`) renders as `Item`; an action (`control: "button"`, or
 * `onClick` with no `url`) as `Button`; anything else — a label-only
 * row like a logged-in username — as `Item`'s plain label, not an inert
 * `<button>` announced as an action that does nothing. Explicit `control`
 * always wins over the `url`-presence inference, so an action item may
 * carry a `url` yet render as a button. Toggle-style rows compose
 * `Button` plus a `slot` — there is no dedicated toggle component.
 */
const FooterRow = ({
  item,
  currentUrl,
  LinkComponent,
  tooltip,
}: FooterRowProps): React.ReactElement => {
  // Shared row props — each switch case complements its kind-specific ones.
  const shared = { icon: item.icon, slot: item.slot, tooltip };

  const kind =
    item.control === "button" || (!item.url && item.onClick)
      ? "action"
      : item.url
        ? "link"
        : "label";

  switch (kind) {
    case "link":
      return (
        <Item
          {...shared}
          url={item.url}
          LinkComponent={LinkComponent}
          active={item.url === currentUrl}
        >
          {item.label}
        </Item>
      );
    case "action":
      return (
        <Button {...shared} onClick={item.onClick}>
          {item.label}
        </Button>
      );
    default:
      return <Item {...shared}>{item.label}</Item>;
  }
};

/**
 * SideNavigation.Footer — the region pinned to the bottom, reserved for
 * user-related content. It always renders; without items it is an empty
 * `<footer>`. Data-only: `root` is the footer's only data
 * surface — free-form leaves (`LeafFooterItem`, buttons via
 * `control`/`onClick`) and depth-1 expandables (`ExpandableFooterItem`,
 * whose children disclose through the same native `<details>` disclosure
 * the content tree uses). A certificate-user application, for instance,
 * composes the `certificate` icon and omits the logout item itself.
 *
 * While the rail is collapsed (`expanded` false) the rows show their icons
 * only, and each top-level leaf row names itself in a tooltip.
 *
 * @implements ds:apps.subcomponent.side_navigation-footer
 */
const Footer = ({
  className,
  root,
  LinkComponent = "a",
  currentUrl,
  expanded = true,
  onDrillDown,
  ...props
}: FooterProps): React.ReactElement => {
  const list = root?.items ?? [];

  return (
    <footer
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      {/* `label` keys every row (required on LeafFooterItem, so it is the
          row's identity): list reorders preserve row state. Two
          same-labelled rows collide — ambiguous UI, left to the consumer. */}
      {list.length > 0 ? (
        <ul className="list">
          {list.map((entry: FooterItem) =>
            "items" in entry && entry.items.length > 0 ? (
              <Expandable
                key={entry.label}
                heading={entry.label}
                icon={entry.icon}
                collapseOnChildClick
                onDrillDown={onDrillDown}
                // Seed from whether a child row is the current location;
                // the disclosure's one-way sync re-opens it on navigation.
                // The `url !== undefined` guard matters: without it, a
                // label-only child (no `url`) matches an unset `currentUrl`
                // (`undefined === undefined`) and the disclosure seeds open
                // whenever `currentUrl` isn't wired.
                defaultExpanded={entry.items.some(
                  (child) =>
                    child.url !== undefined && child.url === currentUrl,
                )}
              >
                {/* Children never show icons: their labels align with the
                    parent's label instead. */}
                {entry.items.map((child) => (
                  <FooterRow
                    key={child.label}
                    item={{ ...child, icon: undefined }}
                    currentUrl={currentUrl}
                    LinkComponent={LinkComponent}
                  />
                ))}
              </Expandable>
            ) : (
              <FooterRow
                key={entry.label}
                item={entry}
                currentUrl={currentUrl}
                LinkComponent={LinkComponent}
                tooltip={expanded ? undefined : entry.label}
              />
            ),
          )}
        </ul>
      ) : null}
    </footer>
  );
};

export default Footer;
