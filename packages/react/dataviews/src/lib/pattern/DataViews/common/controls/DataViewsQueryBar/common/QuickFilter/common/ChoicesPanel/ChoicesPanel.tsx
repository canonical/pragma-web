import { readKeyPress } from "@canonical/dataviews-core/bindings";
import { Button, Icon } from "@canonical/react-ds-global";
import { CheckboxInput, TextInput } from "@canonical/react-ds-global-form";
import type { KeyboardEvent, ReactElement } from "react";
import { useId } from "react";
import { AssistiveText } from "../../../../../../../../../common/index.js";
import type { ChoicesPanelProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds data-views-quick-filter-choices";

/**
 * A choice's panel: a checkbox per option, the schema's or, where they are
 * the server's, those its facet lists, beside any the field holds; each
 * option's count, where a facet answers the applied query, is part of its
 * name. Each tick commits at once, one transition, and the panel stays
 * open. Once scripts run, a search, named on screen, narrows the options
 * past ten, saying how many it leaves, Up and Down move between it and
 * the checkboxes, and a standing set can move to the other set operator.
 * While the server's options are on their way, and where there are none,
 * the panel says so, and it says how many arrived.
 */
export default function ChoicesPanel({
  filter,
  filters,
  className,
  ...rest
}: ChoicesPanelProps): ReactElement {
  const optionId = useId();
  const { search, options, emptyText, switch: other } = filter;

  /** Up and Down move between the search and the checkboxes. */
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const id = event.currentTarget.dataset["control"] ?? "";
    if (filters.press(id, readKeyPress(event.nativeEvent, null))) {
      event.preventDefault();
    }
  };

  return (
    <fieldset
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <legend className="legend">{filter.legend}</legend>
      {search !== null && (
        <div className="search">
          <Icon icon="search" />
          <TextInput
            // The text input has no search type: the role says what it is.
            role="searchbox"
            aria-label={search.label}
            // Its name on screen too, beside the search icon.
            placeholder={search.label}
            value={search.text}
            data-control={search.id}
            onChange={(event) => filters.type(search.id, event.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => filters.arrive(search.id)}
            onBlur={filters.leave}
          />
        </div>
      )}
      {/* Present from the start, so what it says is heard: the options
          on their way, how many arrived, and how many the search leaves. */}
      <AssistiveText role="status">{filter.status}</AssistiveText>
      <div className="options">
        {emptyText !== null && <p className="status">{emptyText}</p>}
        {options.map(
          ({ id, label, checked, disabled, count, name, value }, index) => (
            <label key={id} htmlFor={`${optionId}${index}`} className="option">
              <CheckboxInput
                id={`${optionId}${index}`}
                data-control={id}
                name={name ?? undefined}
                value={value}
                checked={checked}
                disabled={disabled}
                onChange={() => filters.choose(id)}
                onKeyDown={handleKeyDown}
                onFocus={() => filters.arrive(id)}
                onBlur={filters.leave}
              />
              {label}
              {count !== null && (
                <>
                  <AssistiveText>, </AssistiveText>
                  <span className="count">{count}</span>
                </>
              )}
            </label>
          ),
        )}
      </div>
      {other !== null && (
        <Button
          type="button"
          importance="tertiary"
          className="switch"
          data-control={other.id}
          onClick={() => filters.choose(other.id)}
          onFocus={() => filters.arrive(other.id)}
          onBlur={filters.leave}
        >
          {other.label}
        </Button>
      )}
    </fieldset>
  );
}
