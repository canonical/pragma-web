import type { Snippet } from "svelte";

/** A selectable option for choice-style inputs (Select, Choices, Combobox). */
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

/** The options of a choice-style input. */
export type OptionsProps<Value extends string = string> = {
  options: readonly Option<Value>[];
};

/**
 * ARIA wiring for an option group's fieldset. The field tier supplies these, so
 * the group is named by the field label and conveys its description, required
 * state and validity.
 */
export type GroupAriaProps = {
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
  "aria-required"?: boolean | "true" | "false";
  "aria-errormessage"?: string;
};

/** Native text-like input types associated with a text input. */
export type NativeInputType =
  "text" | "password" | "email" | "number" | "tel" | "url";

/** Text or a snippet rendered as a decoration beside a control. */
export type Adornment = string | Snippet;
