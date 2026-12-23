import type React from "react";

// Shared presentational input types (no react-hook-form). The field tier
// (`fields/types.ts`) re-exports these and layers the RHF/binding types on top.

export type BaseProps = {
  id?: string;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * ARIA wiring for an option group's fieldset. The field tier supplies these, so
 * the group is named by the field label and conveys its description, required
 * state and validity.
 */
export type GroupAriaProps = Pick<
  React.AriaAttributes,
  | "aria-labelledby"
  | "aria-describedby"
  | "aria-invalid"
  | "aria-required"
  | "aria-errormessage"
>;

/** A selectable option for choice-style inputs (Select, Combobox, Choices…). */
export type Option<Value extends string = string> = {
  value: Value;
  label: string;
  /** One-line muted text shown beneath the label (Choices renders it in every layout) */
  description?: string;
  disabled?: boolean;
  /**
   * BCP 47 language of the label, when it differs from the page's: a language
   * picker labels each option in its own language, and `lang` lets assistive
   * technology pronounce it correctly.
   */
  lang?: string;
};

/**
 * A labelled group of options, rendered as an `<optgroup>` in a select. An input
 * whose options carry more fields passes its own option type.
 */
export type OptionGroup<OptionType extends Option = Option> = {
  label: string;
  disabled?: boolean;
  options: readonly OptionType[];
};

/** An entry in a select's `options` list: a single option or a labelled group. */
export type SelectOption<Value extends string = string> =
  Option<Value> | OptionGroup<Option<Value>>;

export type OptionsProps<Value extends string = string> = {
  options: readonly Option<Value>[];
};

/** Native text-like input types associated with a text input. */
export type NativeInputType =
  "text" | "password" | "email" | "number" | "tel" | "url";
