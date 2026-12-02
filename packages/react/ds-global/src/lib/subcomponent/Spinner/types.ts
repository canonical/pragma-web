import type { IconComponentProps } from "../../component/Icon/index.js";

/**
 * The Spinner has no props of its own beyond those of the icon it renders:
 * it always renders the `spinner` icon and animates it.
 *
 * Like every icon, the Spinner is decorative by default (`aria-hidden="true"`).
 * Pass an `aria-label` (or `aria-labelledby`) when the spinner is the only
 * indication that work is in progress; it is then exposed as a named `img`.
 * When the spinner sits inside a control that already announces its busy
 * state (e.g. a submitting Button), leave it decorative.
 */
export type SpinnerProps = IconComponentProps;
