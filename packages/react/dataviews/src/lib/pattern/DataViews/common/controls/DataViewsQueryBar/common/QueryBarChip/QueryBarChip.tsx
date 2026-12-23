import type {
  QueryBarClause,
  QueryBarState,
} from "@canonical/dataviews-core/bindings";
import { memo, type ReactElement, useCallback } from "react";
import { QueryChip } from "../../../../../../../component/QueryChip/index.js";
import {
  useDataViewsValue,
  useIsHydrated,
} from "../../../../../../../hooks/index.js";
import type { QueryBarChipProps } from "./types.js";

/** The format an Entry shows behind its text, and speaks. */
const readFormat = ({
  format,
  template,
}: NonNullable<QueryBarClause["entry"]>) =>
  format === null || template === null
    ? { formatDescription: format ?? undefined }
    : { formatDescription: format, template };

/**
 * One clause of the query as a chip, applied, refused, being built or being
 * edited: a Segment for each part it shows, each editing its part, and an
 * Entry where one is typed in. It reads its own clause, so a commit on
 * another renders nothing here. A refused clause is read-only, in the error
 * tone, with the reason as its description. Before scripts run, its remove
 * control is a link to the query without it.
 */
const QueryBarChip = ({
  id,
  bar,
  ...rest
}: QueryBarChipProps): ReactElement | null => {
  const select = useCallback(
    ({ clauses }: QueryBarState) => clauses.find((clause) => clause.id === id),
    [id],
  );
  const clause = useDataViewsValue(bar.state, { select });
  const hydrated = useIsHydrated();
  // A clause removed shows nothing until the bar drops its chip.
  if (clause === undefined) return null;
  const { label, removeLabel, removeHref, refusal, entry } = clause;
  const handleRemove = (): void => {
    bar.remove(id);
    // Another clause that takes this one's id keeps focus on its control.
    if (bar.state.get().clauses.some((one) => one.id === id)) bar.focused();
  };
  const parts = clause.parts.map((part) => (
    <QueryChip.Segment
      key={part.id}
      data-control={part.id}
      condition={part.condition ?? undefined}
      label={part.spoken ?? undefined}
      onActivate={refusal === null ? () => bar.edit(part.id) : undefined}
      invalid={false}
      description={refusal ?? undefined}
    >
      {part.shown}
    </QueryChip.Segment>
  ));
  if (entry !== null) {
    parts.splice(
      entry.position,
      0,
      // Keyed by its name, so each part's Entry is a new focus, which screen
      // readers announce, and a value picked before it leaves it in place.
      <QueryChip.Entry
        key={entry.label}
        label={entry.label}
        value={entry.value}
        onValueChange={(text) => bar.type(entry.id, text)}
        {...readFormat(entry)}
        suffix={entry.suffix ?? undefined}
        {...(entry.fault === null
          ? { invalid: false }
          : { invalid: true, description: entry.fault })}
      />,
    );
  }
  return (
    <QueryChip
      {...rest}
      id={id}
      label={label}
      severity={refusal === null ? undefined : "error"}
      onRemove={handleRemove}
      removeLabel={removeLabel}
      removeHref={hydrated ? undefined : (removeHref ?? undefined)}
    >
      {parts}
    </QueryChip>
  );
};

export default memo(QueryBarChip);
