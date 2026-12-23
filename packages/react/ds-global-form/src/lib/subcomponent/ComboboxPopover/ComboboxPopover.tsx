import { Badge, Icon } from "@canonical/react-ds-global";
import { useCombobox } from "@canonical/react-hooks";
import type React from "react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { DEFAULT_COMBOBOX_POPOVER_MESSAGES } from "./constants.js";
import type {
  ComboboxEntry,
  ComboboxGroupSelectionState,
  ComboboxOption,
  ComboboxOptionGroup,
  ComboboxPopoverProps,
} from "./types.js";
import {
  areValueSetsEqual,
  clearSelectableOptions,
  filterComboboxItems,
  findSelectedEntryIds,
  flattenComboboxOptions,
  getComboboxGroupKey,
  getGroupSelectionState,
  isComboboxOptionGroup,
  listComboboxEntries,
  selectAllOptions,
  toggleGroupSelection,
  toggleOptionSelection,
} from "./utils/index.js";
import "@canonical/styles-ds-global-form/subcomponent/ComboboxPopover/styles.css";

const componentCssClassName = "ds combobox-popover";

type GroupCheckboxProps = {
  id: string;
  state: ComboboxGroupSelectionState;
  disabled: boolean;
  ariaLabel: string;
  rootPath?: string;
  onChange: () => void;
};

const GroupCheckbox = ({
  id,
  state,
  disabled,
  ariaLabel,
  rootPath,
  onChange,
}: GroupCheckboxProps): React.ReactElement => {
  const inputRef = useCallback(
    (node: HTMLInputElement | null) => {
      if (node) {
        node.indeterminate = state === "indeterminate";
      }
    },
    [state],
  );

  return (
    <span className="checkbox-control">
      <input
        id={id}
        ref={inputRef}
        type="checkbox"
        className="checkbox-input"
        checked={state === "checked"}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={onChange}
      />
      {state === "checked" ? (
        <span className="checkbox-glyph" aria-hidden="true">
          <Icon icon="checkmark" rootPath={rootPath} />
        </span>
      ) : state === "indeterminate" ? (
        <span className="checkbox-glyph" aria-hidden="true">
          <Icon icon="minus" rootPath={rootPath} />
        </span>
      ) : null}
    </span>
  );
};

/**
 * A combobox popover is the panel that opens below a combobox trigger and shows
 * the options users can choose from. It holds a scrollable list of options,
 * which can be grouped into categories, an optional search field, an optional
 * footer with list actions such as Select all, Clear and Reset, and an empty
 * state when nothing matches.
 *
 * `import { ComboboxPopover } from "@canonical/react-ds-global-form";`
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
    onOptionSelect,
    multiple = false,
    open,
    listLabel,
    listLabelledBy,
    combobox: hostCombobox,
    showSearch = false,
    searchValue: controlledSearchValue,
    onSearchChange,
    filterOption,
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

  const [uncontrolledSearch, setUncontrolledSearch] = useState("");
  const isSearchControlled = controlledSearchValue !== undefined;
  const searchQuery = isSearchControlled
    ? controlledSearchValue
    : uncontrolledSearch;

  const [groupExpansionOverrides, setGroupExpansionOverrides] = useState<
    Record<string, boolean>
  >({});

  const expandedGroups = useMemo(() => {
    const expanded = new Set<string>();
    for (const item of items) {
      if (isComboboxOptionGroup(item)) {
        const key = getComboboxGroupKey(item);
        const isExpanded =
          key in groupExpansionOverrides
            ? groupExpansionOverrides[key]
            : item.defaultExpanded !== false;
        if (isExpanded) {
          expanded.add(key);
        }
      }
    }
    return expanded;
  }, [items, groupExpansionOverrides]);

  const hasActiveSearch = showSearch && searchQuery.trim() !== "";
  const visibleItems = useMemo(
    () =>
      showSearch
        ? filterComboboxItems(items, searchQuery, filterOption)
        : [...items],
    [items, showSearch, searchQuery, filterOption],
  );

  const visibleFlatOptions = useMemo(
    () => flattenComboboxOptions(visibleItems),
    [visibleItems],
  );
  const hasGroups = useMemo(
    () => visibleItems.some(isComboboxOptionGroup),
    [visibleItems],
  );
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

  const entries = listComboboxEntries(
    visibleItems.filter(
      (item) =>
        !isComboboxOptionGroup(item) ||
        hasActiveSearch ||
        expandedGroups.has(getComboboxGroupKey(item)),
    ),
  );
  const ownCombobox = useCombobox(
    entries,
    ({ option }) => {
      onOptionSelect?.(option);
      onSelectedValuesChange?.(
        toggleOptionSelection(selectedValues, option.value, multiple),
      );
    },
    {
      selected: findSelectedEntryIds(entries, selectedValues),
      isMultiple: multiple,
    },
  );
  const combobox = hostCombobox ?? ownCombobox;

  const handleSearchInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const nextQuery = event.target.value;
    if (!isSearchControlled) {
      setUncontrolledSearch(nextQuery);
    }
    onSearchChange?.(nextQuery);
  };

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Escape" && searchQuery !== "") {
      event.preventDefault();
      if (!isSearchControlled) {
        setUncontrolledSearch("");
      }
      combobox.close();
      onSearchChange?.("");
    }
  };

  const handleToggleGroupExpand = (group: ComboboxOptionGroup<Value>) => {
    const key = getComboboxGroupKey(group);
    setGroupExpansionOverrides((prev) => ({
      ...prev,
      [key]: !expandedGroups.has(key),
    }));
  };

  const handleToggleGroupSelection = (group: ComboboxOptionGroup<Value>) => {
    const next = toggleGroupSelection(selectedValues, group);
    onSelectedValuesChange?.(next);
  };

  const visibleEnabledOptions = useMemo(
    () => visibleFlatOptions.filter((option) => !option.disabled),
    [visibleFlatOptions],
  );
  const isSelectAllDisabled =
    visibleEnabledOptions.length === 0 ||
    visibleEnabledOptions.every((option) => selectedSet.has(option.value));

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
    onSelectedValuesChange?.(selectAllOptions(selectedValues, visibleItems));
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

  // A listbox cannot hold the groups' controls, so each group has its own.
  const {
    role: _role,
    "aria-label": resolvedListLabel,
    "aria-labelledby": _labelledBy,
    "aria-multiselectable": _multiselectable,
    ...groupedListProps
  } = listProps;

  const renderOptionRow = (
    entry: ComboboxEntry<Value>,
    isIndented: boolean,
  ): React.ReactElement => {
    const { id, option } = entry;

    return (
      <div
        key={id}
        {...combobox.getOptionProps(entry)}
        tabIndex={-1}
        className={[
          "option",
          isIndented && "indented",
          combobox.activeOption?.id === id && "highlighted",
        ]
          .filter(Boolean)
          .join(" ")}
      >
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
  };

  const renderGroup = (
    group: ComboboxOptionGroup<Value>,
    index: number,
  ): React.ReactElement => {
    const groupKey = getComboboxGroupKey(group);
    const isExpanded = hasActiveSearch || expandedGroups.has(groupKey);
    const isDisabled = Boolean(group.disabled);
    const isSelectable = multiple && group.selectable !== false;
    const { state, selectedCount, enabledCount } = getGroupSelectionState(
      group,
      selectedSet,
    );
    const isCheckboxDisabled = isDisabled || enabledCount === 0;
    const isHeaderActive = state === "checked" || state === "indeterminate";
    const groupLabelId = `${generatedId}-group-label-${index}`;
    const groupCheckboxId = `${generatedId}-group-checkbox-${index}`;
    const groupOptionsId = `${generatedId}-group-options-${index}`;

    const badgeCount =
      group.count !== undefined
        ? group.count
        : showGroupCounts && selectedCount > 0
          ? selectedCount
          : undefined;

    const chevron = (
      <span
        className={["chevron", !isExpanded && "collapsed"]
          .filter(Boolean)
          .join(" ")}
        aria-hidden="true"
      >
        <Icon
          icon={isExpanded ? "chevron-down" : "chevron-right"}
          rootPath={rootPath}
        />
      </span>
    );

    const badge =
      badgeCount !== undefined ? <Badge value={badgeCount} /> : null;

    return (
      <fieldset key={groupKey} className="group" aria-labelledby={groupLabelId}>
        {isSelectable ? (
          <div className="group-header" aria-disabled={isDisabled || undefined}>
            <button
              type="button"
              className="group-toggle"
              disabled={isDisabled}
              aria-expanded={isExpanded}
              aria-controls={groupOptionsId}
              aria-label={
                isExpanded
                  ? messages.collapseGroup(group.label)
                  : messages.expandGroup(group.label)
              }
              onClick={() => handleToggleGroupExpand(group)}
            >
              {chevron}
            </button>
            <label htmlFor={groupCheckboxId} className="group-checkbox-label">
              <GroupCheckbox
                id={groupCheckboxId}
                state={state}
                disabled={isCheckboxDisabled}
                ariaLabel={messages.selectGroup(group.label)}
                rootPath={rootPath}
                onChange={() => handleToggleGroupSelection(group)}
              />
              <span
                id={groupLabelId}
                className={["label", isHeaderActive && "selected"]
                  .filter(Boolean)
                  .join(" ")}
              >
                {group.label}
              </span>
            </label>
            {badge}
          </div>
        ) : (
          <button
            type="button"
            className="group-header-button"
            disabled={isDisabled}
            aria-expanded={isExpanded}
            aria-controls={groupOptionsId}
            onClick={() => handleToggleGroupExpand(group)}
          >
            {chevron}
            <span
              id={groupLabelId}
              className={["label", isHeaderActive && "selected"]
                .filter(Boolean)
                .join(" ")}
            >
              {group.label}
            </span>
            {badge}
          </button>
        )}

        {isExpanded ? (
          <div
            id={groupOptionsId}
            className="group-options"
            role="listbox"
            aria-labelledby={groupLabelId}
            aria-multiselectable={multiple || undefined}
          >
            {listComboboxEntries([group]).map((entry) =>
              renderOptionRow(entry, true),
            )}
          </div>
        ) : null}
      </fieldset>
    );
  };

  const renderGroupedListItems = (): React.ReactNode => {
    const nodes: React.ReactNode[] = [];
    let ungroupedBuffer: ComboboxOption<Value>[] = [];
    let ungroupedChunk = 0;

    const flushUngrouped = () => {
      if (ungroupedBuffer.length === 0) {
        return;
      }
      const chunk = ungroupedBuffer;
      ungroupedBuffer = [];
      nodes.push(
        <div
          key={`ungrouped-${ungroupedChunk}`}
          className="ungrouped-options"
          role="listbox"
          aria-label={resolvedListLabel}
          aria-labelledby={listLabelledBy}
          aria-multiselectable={multiple || undefined}
        >
          {listComboboxEntries(chunk).map((entry) =>
            renderOptionRow(entry, false),
          )}
        </div>,
      );
      ungroupedChunk += 1;
    };

    visibleItems.forEach((item, index) => {
      if (isComboboxOptionGroup(item)) {
        flushUngrouped();
        nodes.push(renderGroup(item, index));
      } else {
        ungroupedBuffer.push(item);
      }
    });
    flushUngrouped();

    return nodes;
  };

  const isInlineHidden = popover === undefined && open === false;
  const isEmpty = visibleFlatOptions.length === 0;

  return (
    <div
      {...rest}
      ref={assignRootRef}
      popover={popover}
      hidden={hidden ?? (isInlineHidden || undefined)}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {showSearch ? (
        <div className="search">
          <input
            {...combobox.getInputProps({
              className: "search-input",
              value: searchQuery,
              placeholder: messages.searchPlaceholder,
              "aria-label": messages.searchLabel,
              onChange: handleSearchInputChange,
              onFocus: combobox.open,
              onKeyDown: handleSearchKeyDown,
            })}
            type="search"
          />
          <span className="search-icon" aria-hidden="true">
            <Icon icon="search" rootPath={rootPath} />
          </span>
        </div>
      ) : null}

      {isEmpty ? (
        <div className="empty" role="status">
          {emptyState ?? messages.emptyState}
        </div>
      ) : hasGroups ? (
        <div {...groupedListProps}>{renderGroupedListItems()}</div>
      ) : (
        <div {...listProps}>
          {listComboboxEntries(visibleItems).map((entry) =>
            renderOptionRow(entry, false),
          )}
        </div>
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
