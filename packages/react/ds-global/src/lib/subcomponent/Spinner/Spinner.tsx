import type { ReactElement } from "react";
import { SpinnerIcon } from "../../component/Icon/index.js";
import type { SpinnerProps } from "./types.js";
import "./styles.css";

// The icon adds the `ds icon` base classes; this is the modifier on top.
const componentCssClassName = "spinner";

/**
 * A looping activity indicator built from the spinner icon (the Canonical
 * “circle of friends”), rotating continuously to signal that work is in
 * progress.
 *
 * The Spinner is a single element: the spinner icon rotated continuously by a
 * motion animation. It has no text of its own — labeling is the responsibility
 * of the consumer (e.g. Button, Combobox.Loading).
 *
 * `import { Spinner } from "@canonical/react-ds-global";`
 *
 * It is the generated `SpinnerIcon` with the `spinner` class, so it shares
 * `Icon`'s rendering and accessibility model: the glyph is inline and draws on
 * first paint, decorative by default, exposed as a named `img` when given an
 * `aria-label` or `aria-labelledby`. The rotation pauses under
 * `prefers-reduced-motion`.
 *
 * @implements ds:global.subcomponent.spinner
 */
export default function Spinner({
  className,
  ...props
}: SpinnerProps): ReactElement {
  return (
    <SpinnerIcon
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    />
  );
}
