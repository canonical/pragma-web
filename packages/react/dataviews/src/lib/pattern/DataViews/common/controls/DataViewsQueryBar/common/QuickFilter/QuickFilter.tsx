import type { ReactElement } from "react";
import { memo, useId } from "react";
import { FilterButton } from "../../../../../../../component/FilterButton/index.js";
import { FilterOptions } from "../../../../../../../component/FilterOptions/index.js";
import { useIsHydrated } from "../../../../../../../hooks/index.js";
import { BoundsPanel } from "./common/BoundsPanel/index.js";
import { ChoicesPanel } from "./common/ChoicesPanel/index.js";
import { PanelForm } from "./common/PanelForm/index.js";
import { PresencePanel } from "./common/PresencePanel/index.js";
import { TextPanel } from "./common/TextPanel/index.js";
import type {
  PanelFilter,
  QuickFilterPanelProps,
  QuickFilterProps,
} from "./types.js";

/** The controls a filter's kind edits through. */
const renderPanel = (
  filter: PanelFilter,
  filters: QuickFilterPanelProps<PanelFilter>["filters"],
): ReactElement => {
  switch (filter.kind) {
    case "choices":
      return <ChoicesPanel filter={filter} filters={filters} />;
    case "presence":
      return <PresencePanel filter={filter} filters={filters} />;
    case "text":
      return <TextPanel filter={filter} filters={filters} />;
    default:
      return <BoundsPanel filter={filter} filters={filters} />;
  }
};

/**
 * One field's quick filter, beside the bar's field: its values as words,
 * or a filter button opening a panel of the controls its kind edits
 * through. It draws its own filter alone, which keeps its identity while it
 * says the same, so a commit on another field renders nothing here. While
 * something applies, the words' name says so with its Condition's mark, and
 * an excluded value shows the Exclusion mark. Each choice commits at once,
 * and says what it did. Before scripts run, where the navigation adapter
 * spells hrefs, each word is a link to the query with its condition set or
 * removed, and the panel is a GET form.
 */
const QuickFilter = ({
  filter,
  filters,
  hasHref,
  panelRef,
  ...rest
}: QuickFilterProps): ReactElement => {
  const hydrated = useIsHydrated();
  const wordsId = useId();
  const { label, applied, appliedLabel } = filter;
  const condition = filter.condition ?? undefined;

  if (filter.arrangement === "words") {
    return (
      <FilterOptions
        {...rest}
        id={wordsId}
        label={label}
        multiple={filter.multiple}
        condition={condition}
        appliedLabel={appliedLabel ?? undefined}
        options={filter.words.map(
          ({ id, label: word, current, excludedLabel, href }) => ({
            value: id,
            label: word,
            current,
            excludedLabel: excludedLabel ?? undefined,
            // Links only before scripts: buttons take their place.
            href: hydrated ? undefined : (href ?? undefined),
            onSelect: () => filters.choose(id),
          }),
        )}
      />
    );
  }

  const appliedProps:
    | { readonly applied: number; readonly appliedLabel: string }
    | { readonly applied?: 0 } =
    appliedLabel === null ? {} : { applied, appliedLabel };
  return (
    <FilterButton
      {...rest}
      label={label}
      condition={condition}
      {...appliedProps}
      panelRef={panelRef}
      panelControl={filter.panelId}
    >
      <div className="body">
        <PanelForm hidden={filter.hidden} hasHref={hasHref}>
          {renderPanel(filter, filters)}
        </PanelForm>
      </div>
    </FilterButton>
  );
};

export default memo(QuickFilter);
