import { memo, type ReactElement } from "react";
import { BoundFilter } from "../BoundFilter/index.js";
import { ChoicesFilter } from "../ChoicesFilter/index.js";
import { FurtherConjuncts } from "../FurtherConjuncts/index.js";
import { PresenceFilter } from "../PresenceFilter/index.js";
import { TextFilter } from "../TextFilter/index.js";
import type { FilterControlOfKindProps } from "./types.js";

/** The control of its field's kind. */
const renderControl = ({
  control,
  filters,
}: FilterControlOfKindProps): ReactElement => {
  switch (control.kind) {
    case "choices":
      return <ChoicesFilter control={control} filters={filters} />;
    case "presence":
      return <PresenceFilter control={control} filters={filters} />;
    case "number":
    case "date":
      return <BoundFilter control={control} filters={filters} />;
    case "text":
      return <TextFilter control={control} filters={filters} />;
  }
};

/**
 * One control of the filters, then the conjuncts at its address that it does
 * not edit. The machine keeps an unchanged control's identity, so an edit
 * redraws its own alone.
 */
const FilterControl = ({
  control,
  filters,
}: FilterControlOfKindProps): ReactElement => (
  <>
    {renderControl({ control, filters })}
    {control.further.length === 0 ? null : (
      <FurtherConjuncts conjuncts={control.further} filters={filters} />
    )}
  </>
);

export default memo(FilterControl);
