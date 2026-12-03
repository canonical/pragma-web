import type { ReactElement } from "react";
import useIconSymbol from "./hooks/useIconSymbol.js";
import type { IconProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds icon";

/** An empty or whitespace-only label provides no accessible name. */
const hasAccessibleName = (value: string | undefined): boolean =>
  typeof value === "string" && value.trim() !== "";

/**
 * Icons function as visual anchors. They are designed to be metaphorically
 * clear and aesthetically consistent, ensuring that when paired with text or
 * some cases standalone users can identify key interactions and system states
 * at a glance. Only Icons which are near universally understood (like delete or
 * edit) can stand on their own, but even those need accompanying tooltips to
 * explain them.
 *
 * `import { Icon } from "@canonical/react-ds-global";`
 *
 * `Icon` is the shared base of every icon: it renders an icon's SVG content
 * inline, so it draws on first paint, server rendering included, and needs no
 * request. The content is stamped once as a `<symbol>` and drawn with `<use>`.
 * Inside an `IconProvider`, every instance of an icon references the symbol
 * stamped by its first instance; outside one, each instance stamps its own.
 * Import the generated component of a `@canonical/ds-assets` icon
 * (`UserIcon`, `WarningIcon`, …) rather than this base, and build an
 * application's own icons on it, passing the SVG content as `children`.
 *
 * @implements ds:global.component.icon
 */
export default function Icon({
  xmlns = "http://www.w3.org/2000/svg",
  viewBox = "0 0 16 16",
  icon,
  children,
  className,
  role,
  ...props
}: IconProps): ReactElement {
  // Icons are decorative by default and hidden from assistive technology.
  // Providing an accessible name (aria-label/aria-labelledby) or an explicit
  // role exposes the icon as a named image instead. An empty label counts as
  // decorative, mirroring the `alt=""` convention on images.
  const isLabelled =
    hasAccessibleName(props["aria-label"]) ||
    hasAccessibleName(props["aria-labelledby"]);

  const { symbolId, isLeader } = useIconSymbol(icon);

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: decorative icons render aria-hidden="true"; labelled icons render role="img" with an aria-label/aria-labelledby (computed at runtime)
    <svg
      xmlns={xmlns}
      viewBox={viewBox}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      role={role ?? (isLabelled ? "img" : undefined)}
      aria-hidden={isLabelled || role ? undefined : true}
      {...props}
    >
      {isLeader && (
        <symbol id={symbolId} viewBox="0 0 16 16">
          {typeof children === "function" ? children(symbolId) : children}
        </symbol>
      )}
      <use href={`#${symbolId}`} />
    </svg>
  );
}
