import { Badge, Icon } from "@canonical/react-ds-global";
import type React from "react";
import { useCallback, useEffect, useId, useMemo, useRef } from "react";
import { DEFAULT_COMBOBOX_POPOVER_MESSAGES } from "./constants.js";
import type {
  ComboboxEntry,
  ComboboxItem,
  ComboboxOption,
  ComboboxOptionGroup,
  ComboboxPopoverProps,
} from "./types.js";
import {
  areValueSetsEqual,
  clearSelectableOptions,
  flattenComboboxOptions,
  getComboboxGroupKey,
  getGroupSelectionState,
  isComboboxOptionGroup,
  listComboboxEntries,
  selectAllOptions,
} from "./utils/index.js";
import "@canonical/styles-ds-global-form/subcomponent/ComboboxPopover/styles.css";

const componentCssClassName = "ds combobox-popover";

/**
 * A combobox popover is the panel that opens below a combobox trigger and shows
 * the options users can choose from. It holds a scrollable list of options,
 * which can be grouped into categories, an optional footer with list actions
 * such as Select all, Clear and Reset, and an empty state when nothing matches.
 *
 * @implements ds:global.subcomponent.combobox_popover
 */
const ComboboxPopover = <Value extends string = string>(
  props: ComboboxPopoverProps<Value>,
): React.ReactElement => {
  const {
    items,
    selectedValues = [],
    onSelectedValuesChange,
    multiple = false,
    open,
    listLabel,
    listLabelledBy,
    combobox,
    foldedGroups,
    showGroupCounts = false,
    showFooter = false,
    initialSelectedValues,
    onReset,
    emptyState,
    messages: messageOverrides,
    rootPath,
    className,
    popover,
    hidden,
    ref: consumerRef,
    ...rest
  } = props;
  const generatedId = useId();
  const messages = useMemo(
    () => ({ ...DEFAULT_COMBOBOX_POPOVER_MESSAGES, ...messageOverrides }),
    [messageOverrides],
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const assignRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof consumerRef === "function") {
        consumerRef(node);
      } else if (consumerRef) {
        consumerRef.current = node;
      }
    },
    [consumerRef],
  );

  const flatOptions = useMemo(() => flattenComboboxOptions(items), [items]);
  const selectedSet = useMemo(() => new Set(selectedValues), [selectedValues]);

  // Sync the native Popover API when the `popover` attribute is in use.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || popover === undefined || open === undefined) {
      return;
    }
    try {
      const isCurrentlyOpen = el.matches(":popover-open");
      if (open && !isCurrentlyOpen) {
        el.showPopover();
      } else if (!open && isCurrentlyOpen) {
        el.hidePopover();
      }
    } catch {
      // Popover API is unavailable in this environment or already in target state.
    }
  }, [popover, open]);

  const enabledOptions = useMemo(
    () => flatOptions.filter((option) => !option.disabled),
    [flatOptions],
  );
  const isSelectAllDisabled =
    enabledOptions.length === 0 ||
    enabledOptions.every((option) => selectedSet.has(option.value));

  const clearedValues = useMemo(
    () => clearSelectableOptions(selectedValues, items),
    [selectedValues, items],
  );
  const isClearDisabled = clearedValues.length === selectedValues.length;

  const showReset =
    initialSelectedValues !== undefined || onReset !== undefined;
  const isResetDisabled =
    initialSelectedValues !== undefined &&
    areValueSetsEqual(selectedValues, initialSelectedValues);

  const handleSelectAll = () => {
    onSelectedValuesChange?.(selectAllOptions(selectedValues, items));
  };

  const handleClear = () => {
    onSelectedValuesChange?.(clearedValues);
  };

  const handleReset = () => {
    if (initialSelectedValues !== undefined) {
      onSelectedValuesChange?.([...initialSelectedValues]);
    }
    onReset?.();
  };

  const listProps = combobox.getListProps({
    className: "list",
    ...(listLabelledBy
      ? { "aria-labelledby": listLabelledBy }
      : { "aria-label": listLabel ?? "Options" }),
  });

  /** What makes an element the option that stands for an entry. */
  const getEntryProps = (
    entry: ComboboxEntry<Value>,
    entryClassName: string,
  ) => ({
    ...combobox.getOptionProps(entry),
    tabIndex: -1,
    className: [
      entryClassName,
      combobox.activeOption?.id === entry.id && "highlighted",
    ]
      .filter(Boolean)
      .join(" "),
  });

  const renderOptionRow = (
    entry: ComboboxEntry<Value>,
    option: ComboboxOption<Value>,
    entryClassName: string,
  ): React.ReactElement => (
    <div key={entry.id} {...getEntryProps(entry, entryClassName)}>
      {multiple ? (
        <span className="checkbox" aria-hidden="true">
          {selectedSet.has(option.value) ? (
            <Icon icon="checkmark" rootPath={rootPath} />
          ) : null}
        </span>
      ) : null}
      <span className="label" lang={option.lang}>
        {option.label}
      </span>
      {option.count !== undefined ? (
        <span className="count">{option.count}</span>
      ) : null}
    </div>
  );

  const renderGroupHeader = (
    group: ComboboxOptionGroup<Value>,
    entries: readonly ComboboxEntry<Value>[],
    labelId: string,
  ): React.ReactElement => {
    const findEntry = (action: "fold" | "select") =>
      entries.find((entry) => "group" in entry && entry.action === action);
    const foldEntry = findEntry("fold");
    const selectEntry = findEntry("select");
    const isFolded = foldedGroups?.has(getComboboxGroupKey(group)) ?? false;
    const { state, selectedCount } = getGroupSelectionState(group, selectedSet);
    const badgeCount =
      group.count ??
      (showGroupCounts && selectedCount > 0 ? selectedCount : undefined);
    const badgeId = `${labelId}-badge`;

    const label = (
      <span
        id={labelId}
        className={["label", state !== "unchecked" && "selected"]
          .filter(Boolean)
          .join(" ")}
      >
        {group.label}
      </span>
    );
    const badge =
      badgeCount !== undefined ? (
        <Badge id={badgeId} value={badgeCount} />
      ) : null;
    const chevron = (
      <span
        className={["chevron", isFolded && "collapsed"]
          .filter(Boolean)
          .join(" ")}
        aria-hidden="true"
      >
        <Icon
          icon={isFolded ? "chevron-right" : "chevron-down"}
          rootPath={rootPath}
        />
      </span>
    );
    // An option can be neither `aria-expanded` nor `aria-selected` in part, so
    // the names say what choosing it does and how much is selected.
    const foldProps = {
      "aria-label": isFolded
        ? messages.expandGroup(group.label)
        : messages.collapseGroup(group.label),
      "aria-describedby": badge ? badgeId : undefined,
    };

    const selectProps = {
      "aria-label": messages.selectGroup(
        group.label,
        state === "indeterminate"
          ? { selectedCount, optionCount: group.options.length }
          : undefined,
      ),
    };

    if (foldEntry && !selectEntry) {
      return (
        <div
          {...getEntryProps(foldEntry, "group-header-button")}
          {...foldProps}
        >
          {chevron}
          {label}
          {badge}
        </div>
      );
    }

    return (
      <div className="group-header">
        {foldEntry ? (
          <span {...getEntryProps(foldEntry, "group-toggle")} {...foldProps}>
            {chevron}
          </span>
        ) : null}
        {selectEntry ? (
          <span
            {...getEntryProps(selectEntry, `group-checkbox-label ${state}`)}
            {...selectProps}
          >
            <span className="checkbox" aria-hidden="true">
              {state !== "unchecked" ? (
                <Icon
                  icon={state === "checked" ? "checkmark" : "minus"}
                  rootPath={rootPath}
                />
              ) : null}
            </span>
            {label}
          </span>
        ) : (
          label
        )}
        {badge}
      </div>
    );
  };

  const renderItem = (
    item: ComboboxItem<Value>,
    index: number,
  ): React.ReactNode => {
    const entries = listComboboxEntries([item], multiple, foldedGroups);
    const renderOptions = (entryClassName: string) =>
      entries.map((entry) =>
        "option" in entry
          ? renderOptionRow(entry, entry.option, entryClassName)
          : null,
      );
    if (!isComboboxOptionGroup(item)) {
      return renderOptions("option");
    }

    const labelId = `${generatedId}-group-label-${index}`;
    return (
      // biome-ignore lint/a11y/useSemanticElements: a listbox takes options and groups, not a fieldset
      <div
        key={getComboboxGroupKey(item)}
        role="group"
        className="group"
        aria-labelledby={labelId}
        aria-disabled={item.disabled || undefined}
      >
        {renderGroupHeader(item, entries, labelId)}
        {renderOptions("option indented")}
      </div>
    );
  };

  const isInlineHidden = popover === undefined && open === false;
  const isEmpty = flatOptions.length === 0;

  return (
    <div
      {...rest}
      ref={assignRootRef}
      popover={popover}
      hidden={hidden ?? (isInlineHidden || undefined)}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {isEmpty ? (
        <div className="empty">{emptyState ?? messages.emptyState}</div>
      ) : (
        <div {...listProps}>{items.map(renderItem)}</div>
      )}

      {showFooter ? (
        <div className="footer">
          <div className="actions-start">
            {multiple ? (
              <button
                type="button"
                className="action"
                disabled={isSelectAllDisabled}
                onClick={handleSelectAll}
              >
                {messages.selectAll}
              </button>
            ) : null}
          </div>
          <div className="actions-end">
            <button
              type="button"
              className="action"
              disabled={isClearDisabled}
              onClick={handleClear}
            >
              {messages.clear}
            </button>
            {showReset ? (
              <button
                type="button"
                className="action"
                disabled={isResetDisabled}
                onClick={handleReset}
              >
                {messages.reset}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default ComboboxPopover;
