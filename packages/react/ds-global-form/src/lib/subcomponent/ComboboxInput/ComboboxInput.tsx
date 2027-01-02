import { Badge, Chip, Icon, Tag } from "@canonical/react-ds-global";
import type React from "react";
import {
  useCallback,
  useEffect,
  useEffectEvent,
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
  useComboboxEntries,
} from "../ComboboxPopover/index.js";
import { DEFAULT_COMBOBOX_INPUT_MESSAGES } from "./constants.js";
import { useSelectionChips } from "./hooks/index.js";
import type { ComboboxInputProps } from "./types.js";
import { readArrowSide } from "./utils/index.js";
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
    onBlur,
    onFocus,
    onKeyDown,
    multiple = false,
    disabled = false,
    readOnly = false,
    required = false,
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
  const anchorName = buildAnchorName(generatedId);
  const messages = useMemo(
    () => ({ ...DEFAULT_COMBOBOX_INPUT_MESSAGES, ...messageOverrides }),
    [messageOverrides],
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

  const [isFocused, setIsFocused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typedText, setTypedText] = useState("");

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

  const commitValues = useCallback(
    (nextValues: Value[]) => {
      if (disabled || readOnly) {
        return;
      }
      if (!isControlled) {
        setUncontrolledValues(nextValues);
      }
      if (multiple) {
        onChange?.(nextValues);
      } else {
        onChange?.(nextValues.at(0));
      }
    },
    [disabled, readOnly, isControlled, multiple, onChange],
  );

  const resetText = () => {
    setTypedText("");
    setIsTyping(false);
  };

  const { combobox, foldedGroups } = useComboboxEntries(
    filteredItems,
    selectedValues,
    (nextValues) => {
      resetText();
      commitValues(nextValues);
    },
    { multiple, isFiltered: filterQuery.trim() !== "" },
  );
  const { isOpen } = combobox;

  const closePopover = () => {
    combobox.close();
    if (!multiple) {
      resetText();
    }
  };

  // Close the popover when clicking outside the combobox root.
  const handleOutsidePointerDown = useEffectEvent((event: PointerEvent) => {
    if (!rootRef.current?.contains(event.target as Node)) {
      closePopover();
    }
  });
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
    };
  }, [isOpen]);

  // Put the label of the selected option back when the form is sent, so that
  // what shows is what is sent. A field of one value sends no typed text.
  const isDraft = !multiple && isTyping;
  const handleFormSubmit = useEffectEvent(closePopover);
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!isDraft || !form) {
      return;
    }
    form.addEventListener("submit", handleFormSubmit);
    return () => {
      form.removeEventListener("submit", handleFormSubmit);
    };
  }, [isDraft]);

  // Close the popover when the field stops taking changes while it is open.
  const isLocked = disabled || readOnly;
  const closeWhenLocked = useEffectEvent(closePopover);
  useEffect(() => {
    if (isLocked) {
      closeWhenLocked();
    }
  }, [isLocked]);

  const handleFooterChange = (nextValues: Value[]) => {
    // A footer action disables its own button, which would lose the focus.
    inputRef.current?.focus();
    commitValues(nextValues);
  };

  const chips = useSelectionChips(selectedValues, commitValues, inputRef);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setTypedText(event.target.value);
    setIsTyping(true);
    chips.reset();
  };

  const handleInputFocus = (event: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    chips.reset();
    onFocus?.(event);
  };

  const handleRootBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (rootRef.current?.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsFocused(false);
    chips.reset();
    closePopover();
    if (onBlur) {
      onBlur(event as unknown as React.FocusEvent<HTMLInputElement>);
    }
  };

  const handleTriggerMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    // The field can also be disabled by its fieldset.
    if (readOnly || inputRef.current?.matches(":disabled")) {
      return;
    }
    const target = event.target as HTMLElement;
    if (target === inputRef.current || target.closest(".ds.chip")) {
      return;
    }
    event.preventDefault();
    inputRef.current?.focus();
    if (isOpen) {
      combobox.close();
    } else {
      combobox.open();
    }
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    // While composing, the keys belong to the input method. Safari marks the
    // one that ends a composition 229.
    const isComposing = event.nativeEvent.isComposing || event.keyCode === 229;
    if (event.defaultPrevented || isLocked || isComposing) {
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
          resetText();
        }
      } else if (typedText !== "" || selectedValues.length > 0) {
        event.preventDefault();
        resetText();
        commitValues([]);
      }
      return;
    }

    if (multiple && selectedValues.length > 0) {
      const atStart =
        event.currentTarget.selectionStart === 0 &&
        event.currentTarget.selectionEnd === 0;
      if (atStart && readArrowSide(event) === "start") {
        event.preventDefault();
        chips.focusLast();
      } else if (event.key === "Backspace" && typedText === "") {
        event.preventDefault();
        chips.remove(selectedValues.length - 1, "none");
      }
    }
  };

  const handleRootKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && isOpen && event.target !== inputRef.current) {
      event.preventDefault();
      closePopover();
      inputRef.current?.focus();
    }
  };

  const inputProps = combobox.getInputProps({
    ...restInputProps,
    onChange: handleInputChange,
    onKeyDown: handleInputKeyDown,
  });

  /** What the field says of its list, beside the attributes. */
  const formatStatus = (): string => {
    if (!isOpen) {
      return "";
    }
    if (String(restInputProps["aria-busy"]) === "true") {
      return messages.loading;
    }
    const matchCount = flattenComboboxOptions(filteredItems).length;
    if (matchCount > 0) {
      return messages.optionCount(matchCount);
    }
    return typeof emptyState === "string" ? emptyState : messages.emptyState;
  };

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
                    <Tag
                      key={val}
                      severity="information"
                      value={label}
                      className="selection-tag"
                    />
                  );
                }
                return (
                  <Chip
                    key={val}
                    ref={(node: HTMLButtonElement | null) =>
                      chips.setChip(index, node)
                    }
                    severity="information"
                    value={label}
                    className="selection-chip"
                    disabled={disabled}
                    tabIndex={chips.activeIndex === index ? 0 : -1}
                    aria-label={messages.removeChip(label)}
                    onKeyDown={(
                      event: React.KeyboardEvent<HTMLButtonElement>,
                    ) => chips.handleKeyDown(event, index)}
                    onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
                      const wasFocused =
                        event.currentTarget === document.activeElement;
                      chips.remove(index, wasFocused ? "next" : "none");
                    }}
                  />
                );
              })
            : null}
          <input
            {...inputProps}
            ref={assignInputRef}
            id={inputId}
            type="text"
            disabled={disabled}
            readOnly={readOnly}
            placeholder={
              multiple && selectedValues.length > 0 ? undefined : placeholder
            }
            value={inputValue}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            // Not `required`: the browser would ask for text, not a choice.
            aria-required={
              restInputProps["aria-required"] ?? (required || undefined)
            }
            className={["entry", isEntryCollapsed && "collapsed"]
              .filter(Boolean)
              .join(" ")}
            onFocus={handleInputFocus}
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
        onSelectedValuesChange={handleFooterChange}
        combobox={combobox}
        foldedGroups={foldedGroups}
        listLabel={ariaLabel}
        listLabelledBy={ariaLabelledBy}
        showGroupCounts={showGroupCounts}
        showFooter={showFooter}
        initialSelectedValues={initialSelectedValues}
        onReset={onReset}
        emptyState={emptyState}
        messages={messages}
        rootPath={rootPath}
        style={{ positionAnchor: anchorName } as React.CSSProperties}
      />

      {/* Always drawn, since a status that arrives with its text can go unheard. */}
      <div className="status" role="status">
        {formatStatus()}
      </div>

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
