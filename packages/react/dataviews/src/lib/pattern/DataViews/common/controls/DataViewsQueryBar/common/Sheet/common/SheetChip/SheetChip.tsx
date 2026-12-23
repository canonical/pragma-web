import type { ReactElement } from "react";
import { QueryChip } from "../../../../../../../../../component/QueryChip/index.js";
import { useIsHydrated } from "../../../../../../../../../hooks/index.js";
import type { SheetChipProps } from "./types.js";

/**
 * One applied clause in the sheet, read-only: its parts are plain text,
 * so the chip's one tab stop is its remove control, which is named by the
 * clause and called with its id, or, before scripts run, a link to where
 * removing it leads. It stands in no toolbar, so it takes no id;
 * it carries its remove control's id as `data-control`, for focus to find it. A
 * refused filter or search is the error tone, its reason describing the
 * remove control.
 */
export default function SheetChip({
  clause: { id, label, removeId, removeLabel, removeHref, refusal, parts },
  onRemove,
}: SheetChipProps): ReactElement {
  const hydrated = useIsHydrated();
  return (
    <QueryChip
      data-control={removeId}
      label={label}
      severity={refusal === null ? undefined : "error"}
      onRemove={() => onRemove(id)}
      removeLabel={removeLabel}
      {...(hydrated || removeHref === null ? {} : { removeHref })}
    >
      {parts.map((part) => (
        <QueryChip.Segment
          key={part.id}
          data-part={part.part}
          condition={part.condition ?? undefined}
          label={part.spoken ?? undefined}
          {...(refusal === null ? {} : { description: refusal })}
        >
          {part.shown}
        </QueryChip.Segment>
      ))}
    </QueryChip>
  );
}
