import { Button } from "@canonical/react-ds-global";
import type { ReactElement } from "react";
import {
  useHydrationFocusHandoff,
  useIsHydrated,
} from "../../../../../../../hooks/index.js";
import type { FilterActionProps } from "./types.js";

/**
 * A control that is a link before scripts run and a button after, which
 * takes the focus the link had.
 */
export default function FilterAction({
  action: { id, label, href },
  onChoose,
  className,
}: FilterActionProps): ReactElement | null {
  const hydrated = useIsHydrated();
  const { outgoing: link, successor: button } =
    useHydrationFocusHandoff(hydrated);
  if (hydrated) {
    return (
      <Button
        ref={button}
        type="button"
        importance="tertiary"
        className={className}
        data-control={id}
        onClick={() => onChoose(id)}
      >
        {label}
      </Button>
    );
  }
  return href === null ? null : (
    <a ref={link} className={className} href={href}>
      {label}
    </a>
  );
}
