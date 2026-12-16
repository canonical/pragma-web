import type React from "react";
import { CANONICAL_LOGO } from "./constants.js";
import type { CanonicalLogoProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds canonical-logo";

/**
 * Canonical logo placeholder for story brand slots: the circle-of-friends
 * glyph the SideNavigation header seats at the foot of its brand-coloured
 * logo tag. Decorative — the application name beside it names the logo
 * link. A stand-in for the real Canonical logo.
 */
const CanonicalLogo = ({
  className,
  ...props
}: CanonicalLogoProps): React.ReactElement => {
  return (
    <span
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      <img src={CANONICAL_LOGO} alt="" className="mark" />
    </span>
  );
};

export default CanonicalLogo;
