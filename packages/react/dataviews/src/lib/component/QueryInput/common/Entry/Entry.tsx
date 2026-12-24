import type { ReactElement } from "react";
import { useRovingItem } from "../../../../common/Roving/index.js";
import type { EntryProps } from "./types.js";
import "@canonical/styles-dataviews/component/QueryInput/common/Entry/styles.css";

const componentCssClassName = "ds query-input-entry";

/**
 * QueryInput's free-text entry, one control of the toolbar. Before scripts
 * run it is a plain search input, which submits with the host's GET form
 * when it has a `name`, and is inert without one. Once they run it is the
 * combobox that controls the suggestions.
 */
export default function Entry({
  isMounted,
  control,
  getEntryProps,
  ...props
}: EntryProps): ReactElement {
  const rovingItem = useRovingItem(control);

  if (!isMounted) {
    return (
      <input
        {...props}
        type="search"
        className={componentCssClassName}
        disabled={props.disabled || props.name === undefined}
      />
    );
  }

  return (
    <input
      {...getEntryProps({ ...props, ...rovingItem })}
      type="text"
      className={componentCssClassName}
    />
  );
}
