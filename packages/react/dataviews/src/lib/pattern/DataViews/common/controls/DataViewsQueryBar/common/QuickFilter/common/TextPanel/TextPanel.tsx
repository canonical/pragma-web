import { listOfferedOperators } from "@canonical/dataviews-core/bindings";
import type { ReactElement } from "react";
import { useDataViewsRoot } from "../../../../../../../hooks/index.js";
import { TypedInput } from "../TypedInput/index.js";
import type { TextPanelProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds data-views-quick-filter-text";

/**
 * A text's panel: one input per operator its source offers on the field,
 * each named by the field and the operator, as "name contains", and each
 * committing on Enter or on leaving it.
 */
export default function TextPanel({
  definition,
  label,
  conjuncts,
  group,
  named,
  onCommit,
  onInvalid,
  className,
  ...rest
}: TextPanelProps): ReactElement {
  const { provider, messages } = useDataViewsRoot("DataViewsQueryBar");
  const offered = listOfferedOperators(definition, provider.capabilities);
  return (
    <div
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {offered.map((operator) => (
        <TypedInput
          key={operator}
          definition={definition}
          operator={operator}
          label={messages.operatorPhrase({ operator, operands: [], label })}
          standing={conjuncts.find(
            ({ ref }) => ref.operator === operator && ref.nth === 0,
          )}
          group={group}
          named={named}
          onCommit={onCommit}
          onInvalid={onInvalid}
        />
      ))}
    </div>
  );
}
