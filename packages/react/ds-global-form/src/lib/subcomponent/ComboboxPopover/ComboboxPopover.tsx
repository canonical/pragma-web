import { Badge, Icon } from "@canonical/react-ds-global";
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
  ComboboxGroupSelectionState,
  ComboboxOption,
  ComboboxOptionGroup,
  ComboboxPopoverProps,
} from "./types.js";
import {
  areValueSetsEqual,
  clearSelectableOptions,
  collectNavigableOptions,
  filterComboboxItems,
  flattenComboboxOptions,
  getComboboxGroupKey,
  getComboboxOptionId,
  getGroupSelectionState,
  isComboboxOptionGroup,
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
  const isHighlightControlled = "highlightedValue" in props;
  const {
    items,
    selectedValues = [],
    onSelectedValuesChange,
    onOptionSelect,
    multiple = false,
    open,
    listLabel,
    listLabelledBy,
    listId,
    highlightedValue: controlledHighlightedValue,
    onHighlightChange,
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
  const resolvedListId = listId ?? `${generatedId}-list`;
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

  const [uncontrolledHighlight, setUncontrolledHighlight] = useState<
    string | undefined
  >(undefined);
  const activeHighlightedValue = isHighlightControlled
    ? controlledHighlightedValue
    : uncontrolledHighlight;

  const setHighlightedValue = useCallback(
    (next: string | undefined) => {
      if (!isHighlightControlled) {
        setUncontrolledHighlight(next);
      }
      onHighlightChange?.(next);
    },
    [isHighlightControlled, onHighlightChange],
  );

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
  const navigableOptions = useMemo(
    () =>
      collectNavigableOptions(visibleItems, expandedGroups, hasActiveSearch),
    [visibleItems, expandedGroups, hasActiveSearch],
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

  // Keep the keyboard-highlighted option visible inside the scrollable list.
  useEffect(() => {
    if (activeHighlightedValue === undefined) {
      return;
    }
    const optionId = getComboboxOptionId(
      resolvedListId,
      activeHighlightedValue,
    );
    const optionEl = document.getElementById(optionId);
    optionEl?.scrollIntoView?.({ block: "nearest" });
  }, [activeHighlightedValue, resolvedListId]);

  const handleSearchInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const nextQuery = event.target.value;
    if (!isSearchControlled) {
      setUncontrolledSearch(nextQuery);
    }
    setHighlightedValue(undefined);
    onSearchChange?.(nextQuery);
  };

  const handleOptionActivate = useCallback(
    (option: ComboboxOption<Value>) => {
      if (option.disabled) {
        return;
      }
      onOptionSelect?.(option);
      const next = toggleOptionSelection(
        selectedValues,
        option.value,
        multiple,
      );
      onSelectedValuesChange?.(next);
    },
    [multiple, onOptionSelect, onSelectedValuesChange, selectedValues],
  );

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (navigableOptions.length === 0) {
      if (event.key === "Escape" && searchQuery !== "") {
        event.preventDefault();
        if (!isSearchControlled) {
          setUncontrolledSearch("");
        }
        onSearchChange?.("");
      }
      return;
    }

    const currentIndex =
      activeHighlightedValue === undefined
        ? -1
        : navigableOptions.findIndex(
            (option) => option.value === activeHighlightedValue,
          );

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const nextIndex =
        currentIndex < navigableOptions.length - 1 ? currentIndex + 1 : 0;
      setHighlightedValue(navigableOptions.at(nextIndex)?.value);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const nextIndex =
        currentIndex > 0 ? currentIndex - 1 : navigableOptions.length - 1;
      setHighlightedValue(navigableOptions.at(nextIndex)?.value);
    } else if (event.key === "Home") {
      event.preventDefault();
      setHighlightedValue(navigableOptions.at(0)?.value);
    } else if (event.key === "End") {
      event.preventDefault();
      setHighlightedValue(navigableOptions.at(-1)?.value);
    } else if (event.key === "Enter" && currentIndex >= 0) {
      event.preventDefault();
      const activeOption = navigableOptions.at(currentIndex);
      if (activeOption) {
        handleOptionActivate(activeOption);
      }
    } else if (event.key === "Escape" && searchQuery !== "") {
      event.preventDefault();
      if (!isSearchControlled) {
        setUncontrolledSearch("");
      }
      setHighlightedValue(undefined);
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

  const activeDescendantId =
    activeHighlightedValue !== undefined &&
    navigableOptions.some((option) => option.value === activeHighlightedValue)
      ? getComboboxOptionId(resolvedListId, activeHighlightedValue)
      : undefined;

  const resolvedListLabel = listLabelledBy
    ? undefined
    : (listLabel ?? "Options");

  const renderOptionRow = (
    option: ComboboxOption<Value>,
    isIndented: boolean,
    inheritedDisabled = false,
  ): React.ReactElement => {
    const isDisabled = Boolean(inheritedDisabled || option.disabled);
    const isSelected = selectedSet.has(option.value);
    const isHighlighted =
      !isDisabled && activeHighlightedValue === option.value;
    const optionId = getComboboxOptionId(resolvedListId, option.value);

    return (
      // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard activation is owned by the combobox input via aria-activedescendant
      <div
        key={option.value}
        id={optionId}
        role="option"
        tabIndex={-1}
        aria-selected={isSelected}
        aria-disabled={isDisabled || undefined}
        className={[
          "option",
          isIndented && "indented",
          isHighlighted && "highlighted",
        ]
          .filter(Boolean)
          .join(" ")}
        onMouseDown={(event) => {
          event.preventDefault();
        }}
        onClick={() =>
          handleOptionActivate(
            isDisabled ? { ...option, disabled: true } : option,
          )
        }
      >
        {multiple ? (
          <span className="checkbox" aria-hidden="true">
            {isSelected ? <Icon icon="checkmark" rootPath={rootPath} /> : null}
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
    const groupLabelId = `${resolvedListId}-group-label-${index}`;
    const groupCheckboxId = `${resolvedListId}-group-checkbox-${index}`;
    const groupOptionsId = `${resolvedListId}-group-options-${index}`;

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
            {group.options.map((option) =>
              renderOptionRow(option, true, isDisabled),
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
          {chunk.map((option) => renderOptionRow(option, false))}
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
          {hasGroups ? (
            <input
              type="search"
              className="search-input"
              value={searchQuery}
              placeholder={messages.searchPlaceholder}
              aria-label={messages.searchLabel}
              aria-controls={isEmpty ? undefined : resolvedListId}
              onChange={handleSearchInputChange}
              onKeyDown={handleSearchKeyDown}
            />
          ) : (
            <input
              type="search"
              role="combobox"
              className="search-input"
              value={searchQuery}
              placeholder={messages.searchPlaceholder}
              aria-label={messages.searchLabel}
              aria-autocomplete="list"
              aria-expanded={!isEmpty}
              aria-controls={isEmpty ? undefined : resolvedListId}
              aria-activedescendant={activeDescendantId}
              onChange={handleSearchInputChange}
              onKeyDown={handleSearchKeyDown}
            />
          )}
          <span className="search-icon" aria-hidden="true">
            <Icon icon="search" rootPath={rootPath} />
          </span>
        </div>
      ) : null}

      {isEmpty ? (
        <div id={resolvedListId} className="empty" role="status">
          {emptyState ?? messages.emptyState}
        </div>
      ) : hasGroups ? (
        <div id={resolvedListId} className="list">
          {renderGroupedListItems()}
        </div>
      ) : (
        <div
          id={resolvedListId}
          className="list"
          role="listbox"
          aria-label={resolvedListLabel}
          aria-labelledby={listLabelledBy}
          aria-multiselectable={multiple || undefined}
        >
          {visibleItems.map((item) =>
            isComboboxOptionGroup(item) ? null : renderOptionRow(item, false),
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
