import type { ReactElement } from "react";
import { SpinnerIcon } from "../../component/Icon/index.js";
import type { SpinnerProps } from "./types.js";
import "./styles.css";

// The icon adds the `ds icon` base classes; this is the modifier on top.
const componentCssClassName = "spinner";

/**
 * An indeterminate activity indicator: the `spinner` icon (the Canonical
 * "circle of friends") rotating continuously to signal that work is in
 * progress. It is the generated `SpinnerIcon` with the `spinner` class, so it
 * shares `Icon`'s rendering and accessibility model — the glyph is inline and
 * draws on first paint, decorative by default, exposed as a named `img` when
 * given an `aria-label`/`aria-labelledby` — and adds the continuous rotation,
 * which pauses under `prefers-reduced-motion`.
 *
 * `import { Spinner } from "@canonical/react-ds-global";`
 *
 * @implements ds:global.subcomponent.spinner
 */
const Spinner = ({ className, ...props }: SpinnerProps): ReactElement => (
  <SpinnerIcon
    {...props}
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
  />
);

export default Spinner;
