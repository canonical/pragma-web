import { Badge, Chip, Icon } from "@canonical/react-ds-global";
import type React from "react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type ComboboxOption,
  ComboboxPopover,
  filterComboboxItems,
  flattenComboboxOptions,
  getComboboxOptionId,
  isComboboxOptionGroup,
} from "../ComboboxPopover/index.js";
import { toggleOptionSelection } from "../ComboboxPopover/utils/comboboxItems.js";
import { DEFAULT_COMBOBOX_INPUT_MESSAGES, PAGE_STEP } from "./constants.js";
import type { ComboboxInputProps } from "./types.js";
import "@canonical/styles-ds-global-form/subcomponent/ComboboxInput/styles.css";

const componentCssClassName = "ds combobox-input";

const normalizeSelection = <Value extends string>(
  value: Value | readonly (Value | undefined)[] | undefined,
  multiple: boolean,
): Value[] => {
  if (value === undefined) {
    return [];
  }
  if (typeof value === "string") {
    return value === "" ? [] : [value];
  }
  const values = value.filter((entry) => entry !== undefined);
  return multiple ? [...new Set(values)] : values.slice(0, 1);
};

const buildAnchorName = (reactId: string): string =>
  `--combobox-${reactId.replace(/[^a-zA-Z0-9-]/g, "")}`;

/**
 * The combobox input is the type-to-filter part of a combobox field. It pairs
 * a trigger, where users type and see their chosen values as removable chips,
 * with a popover list they filter and pick from. It is placed inside the
 * combobox field and is not used on its own.
 *
 * `import { ComboboxInput } from "@canonical/react-ds-global-form";`
 *
 * @implements ds:global.subcomponent.combobox_input
 */
export const ComboboxInput = <Value extends string = string>(
  props: ComboboxInputProps<Value>,
): React.ReactElement => {
  const isControlled = "value" in props;
  const {
    id,
    className,
    style,
    name,
    options,
    value: controlledValue,
    defaultValue,
    onChange,
    onClick,
    onBlur,
    onFocus,
    onKeyDown,
    multiple = false,
    disabled = false,
    readOnly = false,
    required: _required,
    placeholder,
    filterOption,
    resolveOptionLabel,
    showGroupCounts = false,
    showFooter = false,
    initialSelectedValues,
    onReset,
    emptyState,
    messages: messageOverrides,
    rootPath,
    ref: consumerRef,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    ...restInputProps
  } = props;
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-input`;
  const listId = `${generatedId}-list`;
  const anchorName = buildAnchorName(generatedId);
  const messages = useMemo(
    () => ({ ...DEFAULT_COMBOBOX_INPUT_MESSAGES, ...messageOverrides }),
    [messageOverrides],
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFocusChipIndex = useRef<number | null>(null);

  const assignInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (typeof consumerRef === "function") {
        consumerRef(node);
      } else if (consumerRef) {
        consumerRef.current = node;
      }
    },
    [consumerRef],
  );

  const [uncontrolledValues, setUncontrolledValues] = useState<Value[]>(() =>
    normalizeSelection(defaultValue, multiple),
  );

  const selectedValues = useMemo(
    () =>
      isControlled
        ? normalizeSelection(controlledValue, multiple)
        : uncontrolledValues,
    [isControlled, controlledValue, multiple, uncontrolledValues],
  );

  const flatOptions = useMemo(() => flattenComboboxOptions(options), [options]);
  const optionByValue = useMemo(() => {
    const map = new Map<Value, ComboboxOption<Value>>();
    for (const option of flatOptions) {
      map.set(option.value, option);
    }
    return map;
  }, [flatOptions]);

  const getOptionLabel = useCallback(
    (val: Value): string =>
      optionByValue.get(val)?.label ?? resolveOptionLabel?.(val) ?? val,
    [optionByValue, resolveOptionLabel],
  );

  const selectedSingleValue = multiple ? undefined : selectedValues.at(0);
  const selectedSingleLabel =
    selectedSingleValue !== undefined
      ? getOptionLabel(selectedSingleValue)
      : "";

  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [highlightedValue, setHighlightedValue] = useState<Value | undefined>(
    undefined,
  );
  const [activeChipIndex, setActiveChipIndex] = useState(-1);

  const inputValue = multiple
    ? typedText
    : isTyping
      ? typedText
      : selectedSingleLabel;

  const filterQuery = multiple ? typedText : isTyping ? typedText : "";
  const filteredItems = useMemo(
    () => filterComboboxItems(options, filterQuery, filterOption),
    [options, filterQuery, filterOption],
  );

  const filteredFlatOptions = useMemo(
    () => flattenComboboxOptions(filteredItems),
    [filteredItems],
  );
  const navigableOptions = useMemo(
    () => filteredFlatOptions.filter((option) => !option.disabled),
    [filteredFlatOptions],
  );
  const hasGroups = useMemo(
    () => filteredItems.some(isComboboxOptionGroup),
    [filteredItems],
  );

  // Restore focus after a chip is removed via keyboard or focused click.
  useEffect(() => {
    const targetIndex = pendingFocusChipIndex.current;
    if (targetIndex === null) {
      return;
    }
    pendingFocusChipIndex.current = null;
    if (selectedValues.length === 0) {
      setActiveChipIndex(-1);
      inputRef.current?.focus();
      return;
    }
    const clampedIndex = Math.min(targetIndex, selectedValues.length - 1);
    setActiveChipIndex(clampedIndex);
    chipRefs.current.at(clampedIndex)?.focus();
  }, [selectedValues]);

  const commitValues = useCallback(
    (nextValues: Value[]) => {
      if (!isControlled) {
        setUncontrolledValues(nextValues);
      }
      if (multiple) {
        onChange?.(nextValues);
      } else {
        onChange?.(nextValues.at(0));
      }
    },
    [isControlled, multiple, onChange],
  );

  const closePopover = useCallback(() => {
    setIsOpen(false);
    setHighlightedValue(undefined);
    if (!multiple) {
      setIsTyping(false);
      setTypedText("");
    }
  }, [multiple]);

  // Close the popover when clicking outside the combobox root.
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        closePopover();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen, closePopover]);

  const handleOptionSelect = useCallback(
    (option: ComboboxOption<Value>) => {
      if (disabled || readOnly || option.disabled) {
        return;
      }
      if (multiple) {
        setTypedText("");
      } else {
        setIsOpen(false);
        setHighlightedValue(undefined);
        setIsTyping(false);
        setTypedText("");
      }
    },
    [disabled, readOnly, multiple],
  );

  const handleSelectedValuesChange = useCallback(
    (nextValues: Value[]) => {
      if (disabled || readOnly) {
        return;
      }
      commitValues(nextValues);
    },
    [disabled, readOnly, commitValues],
  );

  const removeChipAt = useCallback(
    (index: number, focusFallback: "next" | "previous" | "none") => {
      if (disabled || readOnly) {
        return;
      }
      const nextValues = selectedValues.filter((_, i) => i !== index);
      if (focusFallback !== "none") {
        if (nextValues.length === 0) {
          pendingFocusChipIndex.current = 0;
        } else if (focusFallback === "previous") {
          pendingFocusChipIndex.current = Math.max(0, index - 1);
        } else {
          pendingFocusChipIndex.current = Math.min(
            index,
            nextValues.length - 1,
          );
        }
      }
      commitValues(nextValues);
    },
    [disabled, readOnly, selectedValues, commitValues],
  );

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || readOnly) {
      return;
    }
    const nextText = event.target.value;
    setTypedText(nextText);
    setIsTyping(true);
    setIsOpen(true);
    setHighlightedValue(undefined);
    setActiveChipIndex(-1);
  };

  const handleInputFocus = (event: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    setActiveChipIndex(-1);
    onFocus?.(event);
  };

  const handleRootBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (rootRef.current?.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsFocused(false);
    setActiveChipIndex(-1);
    closePopover();
    if (onBlur) {
      onBlur(event as unknown as React.FocusEvent<HTMLInputElement>);
    }
  };

  const handleTriggerMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || readOnly) {
      return;
    }
    const target = event.target as HTMLElement;
    if (target === inputRef.current || target.closest(".ds.chip")) {
      return;
    }
    event.preventDefault();
    inputRef.current?.focus();
    if (isOpen) {
      setHighlightedValue(undefined);
      setIsOpen(false);
    } else {
      setIsOpen(true);
    }
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled || readOnly) {
      return;
    }

    const currentIndex =
      highlightedValue === undefined
        ? -1
        : navigableOptions.findIndex(
            (option) => option.value === highlightedValue,
          );

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedValue(navigableOptions.at(0)?.value);
        return;
      }
      if (navigableOptions.length > 0) {
        const nextIndex =
          currentIndex < navigableOptions.length - 1 ? currentIndex + 1 : 0;
        setHighlightedValue(navigableOptions.at(nextIndex)?.value);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedValue(navigableOptions.at(-1)?.value);
        return;
      }
      if (navigableOptions.length > 0) {
        const nextIndex =
          currentIndex > 0 ? currentIndex - 1 : navigableOptions.length - 1;
        setHighlightedValue(navigableOptions.at(nextIndex)?.value);
      }
      return;
    }

    if (event.key === "Home" && isOpen) {
      event.preventDefault();
      setHighlightedValue(navigableOptions.at(0)?.value);
      return;
    }

    if (event.key === "End" && isOpen) {
      event.preventDefault();
      setHighlightedValue(navigableOptions.at(-1)?.value);
      return;
    }

    if (event.key === "PageDown" && isOpen) {
      event.preventDefault();
      if (navigableOptions.length > 0) {
        const base = Math.max(currentIndex, 0);
        const nextIndex = Math.min(
          base + PAGE_STEP,
          navigableOptions.length - 1,
        );
        setHighlightedValue(navigableOptions.at(nextIndex)?.value);
      }
      return;
    }

    if (event.key === "PageUp" && isOpen) {
      event.preventDefault();
      if (navigableOptions.length > 0) {
        const base = Math.max(currentIndex, 0);
        const nextIndex = Math.max(base - PAGE_STEP, 0);
        setHighlightedValue(navigableOptions.at(nextIndex)?.value);
      }
      return;
    }

    if (event.key === "Enter" && isOpen && currentIndex >= 0) {
      event.preventDefault();
      const option = navigableOptions.at(currentIndex);
      if (option) {
        handleOptionSelect(option);
        commitValues(
          toggleOptionSelection(selectedValues, option.value, multiple),
        );
      }
      return;
    }

    if (event.key === "Escape") {
      if (isOpen) {
        event.preventDefault();
        closePopover();
        return;
      }
      if (multiple) {
        if (typedText !== "") {
          event.preventDefault();
          setTypedText("");
          setIsTyping(false);
        }
      } else if (typedText !== "" || selectedValues.length > 0) {
        event.preventDefault();
        setTypedText("");
        setIsTyping(false);
        commitValues([]);
      }
      return;
    }

    if (multiple && selectedValues.length > 0) {
      const atStart =
        event.currentTarget.selectionStart === 0 &&
        event.currentTarget.selectionEnd === 0;
      if (event.key === "ArrowLeft" && atStart) {
        event.preventDefault();
        const lastIndex = selectedValues.length - 1;
        setActiveChipIndex(lastIndex);
        chipRefs.current.at(lastIndex)?.focus();
      } else if (event.key === "Backspace" && typedText === "") {
        event.preventDefault();
        removeChipAt(selectedValues.length - 1, "none");
      }
    }
  };

  const handleChipKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      const prevIndex = Math.max(0, index - 1);
      setActiveChipIndex(prevIndex);
      chipRefs.current.at(prevIndex)?.focus();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      if (index < selectedValues.length - 1) {
        const nextIndex = index + 1;
        setActiveChipIndex(nextIndex);
        chipRefs.current.at(nextIndex)?.focus();
      } else {
        setActiveChipIndex(-1);
        inputRef.current?.focus();
      }
    } else if (event.key === "Backspace") {
      event.preventDefault();
      removeChipAt(index, "previous");
    } else if (event.key === "Delete") {
      event.preventDefault();
      removeChipAt(index, "next");
    }
  };

  const handleRootKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && isOpen && event.target !== inputRef.current) {
      event.preventDefault();
      closePopover();
      inputRef.current?.focus();
    }
  };

  const activeDescendantId =
    isOpen &&
    highlightedValue !== undefined &&
    navigableOptions.some((option) => option.value === highlightedValue)
      ? getComboboxOptionId(listId, highlightedValue)
      : "";

  const isEntryCollapsed =
    multiple &&
    selectedValues.length > 0 &&
    !isFocused &&
    !isOpen &&
    typedText === "";

  const suffix = readOnly ? (
    <Icon icon="locked" rootPath={rootPath} />
  ) : multiple && selectedValues.length > 0 ? (
    <Badge value={selectedValues.length} />
  ) : (
    <Icon icon={isOpen ? "chevron-up" : "chevron-down"} rootPath={rootPath} />
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: container delegates Escape from popover buttons and detects focus leaving the composite control
    <div
      ref={rootRef}
      style={style}
      data-open={isOpen || undefined}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      onBlur={handleRootBlur}
      onKeyDown={handleRootKeyDown}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: clicking padding or the suffix focuses the text input and toggles the popover */}
      <div
        className="trigger"
        style={{ anchorName } as React.CSSProperties}
        onMouseDown={handleTriggerMouseDown}
      >
        <div className="content">
          {multiple
            ? selectedValues.map((val, index) => {
                const label = getOptionLabel(val);
                if (readOnly) {
                  return (
                    <Chip
                      key={val}
                      severity="information"
                      value={label}
                      className="selection-chip"
                    />
                  );
                }
                return (
                  <Chip
                    key={val}
                    ref={(node: HTMLButtonElement | null) => {
                      chipRefs.current[index] = node;
                    }}
                    severity="information"
                    value={label}
                    className="selection-chip"
                    disabled={disabled}
                    tabIndex={activeChipIndex === index ? 0 : -1}
                    aria-label={messages.removeChip(label)}
                    onKeyDown={(
                      event: React.KeyboardEvent<HTMLButtonElement>,
                    ) => handleChipKeyDown(event, index)}
                    onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
                      const wasFocused =
                        event.currentTarget === document.activeElement;
                      removeChipAt(index, wasFocused ? "next" : "none");
                    }}
                  />
                );
              })
            : null}
          <input
            {...restInputProps}
            ref={assignInputRef}
            id={inputId}
            type="text"
            role="combobox"
            autoComplete="off"
            disabled={disabled}
            readOnly={readOnly}
            placeholder={
              multiple && selectedValues.length > 0 ? undefined : placeholder
            }
            value={inputValue}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-activedescendant={hasGroups ? undefined : activeDescendantId}
            className={["entry", isEntryCollapsed && "collapsed"]
              .filter(Boolean)
              .join(" ")}
            onClick={(event) => {
              onClick?.(event);
              if (!event.defaultPrevented && !disabled && !readOnly) {
                setIsOpen(true);
              }
            }}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onKeyDown={handleInputKeyDown}
          />
        </div>
        <span className="suffix" aria-hidden="true">
          {suffix}
        </span>
      </div>

      <ComboboxPopover
        popover="manual"
        open={isOpen}
        items={filteredItems}
        multiple={multiple}
        selectedValues={selectedValues}
        onSelectedValuesChange={handleSelectedValuesChange}
        onOptionSelect={handleOptionSelect}
        listId={listId}
        listLabel={ariaLabel}
        listLabelledBy={ariaLabelledBy}
        highlightedValue={isOpen ? highlightedValue : undefined}
        showSearch={false}
        showGroupCounts={showGroupCounts}
        showFooter={showFooter}
        initialSelectedValues={initialSelectedValues}
        onReset={onReset}
        emptyState={emptyState}
        messages={messages}
        rootPath={rootPath}
        style={{ positionAnchor: anchorName } as React.CSSProperties}
      />

      {name
        ? selectedValues.map((postedValue) => (
            <input
              key={postedValue}
              type="hidden"
              name={name}
              value={postedValue}
              disabled={disabled}
            />
          ))
        : null}
    </div>
  );
};

export default ComboboxInput;
