import { type ReactElement, useEffect, useState } from "react";
import type { PendingStatusProps } from "./types.js";

const componentCssClassName = "ds renderer-switch-pending-status";

/**
 * A status that says its words only once it is on the page, so a screen
 * reader hears them as a change to a region it already knows.
 *
 * @implements ds:apps.subcomponent.renderer_switch-pending_status
 */
export default function PendingStatus({
  children,
  className,
  ...rest
}: PendingStatusProps): ReactElement {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return (
    <p
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      role="status"
    >
      {mounted ? children : null}
    </p>
  );
}
