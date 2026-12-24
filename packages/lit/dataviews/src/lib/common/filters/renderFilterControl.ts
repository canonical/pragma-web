import type { FiltersControl } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import renderBoundFilter from "./renderBoundFilter.js";
import renderChoicesFilter from "./renderChoicesFilter.js";
import renderFurtherConjuncts from "./renderFurtherConjuncts.js";
import renderPresenceFilter from "./renderPresenceFilter.js";
import renderTextFilter from "./renderTextFilter.js";
import type { FilterControlProps } from "./types.js";

type Props = FilterControlProps<FiltersControl["kind"]>;

/** The control of its field's kind. */
const renderOfKind = ({ control, ...rest }: Props): TemplateResult => {
  switch (control.kind) {
    case "choices":
      return renderChoicesFilter({ control, ...rest });
    case "presence":
      return renderPresenceFilter({ control, ...rest });
    case "number":
    case "date":
      return renderBoundFilter({ control, ...rest });
    case "text":
      return renderTextFilter({ control, ...rest });
  }
};

/**
 * One control of the filters, then the conjuncts at its address that it does
 * not edit.
 *
 * @param props - The control, and what it runs.
 * @returns The control of its field's kind, and its further conjuncts.
 */
export default function renderFilterControl(props: Props): TemplateResult {
  const { control, filters, scripted } = props;
  return html`${renderOfKind(props)}${
    control.further.length === 0
      ? nothing
      : renderFurtherConjuncts({
          conjuncts: control.further,
          scripted,
          onChoose: filters.choose,
        })
  }`;
}
