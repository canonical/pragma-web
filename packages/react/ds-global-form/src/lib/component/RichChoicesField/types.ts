import type React from "react";
import type { ComponentProps } from "react";
import type { InputProps, WrappedComponentProps } from "../../common/types.js";

export type RichChoiceOption<Value extends string = string> = {
  value: Value;
  /** Freely-shaped label content (text, card, icon, etc.) */
  label: React.ReactNode;
  disabled?: boolean;
};

type AdditionalRichChoicesProps<Value extends string = string> = {
  /** Field name shared by every option input in the group */
  name: string;

  /** Choice options with ReactNode labels */
  options: readonly RichChoiceOption<Value>[];

  /** Multiple selection (checkboxes) vs single (radios) */
  isMultiple?: boolean;

  /** Whether all options are disabled */
  disabled?: boolean;

  /** Whether a selection is required (applied to radio inputs in single-choice mode) */
  required?: boolean;

  /** Selected value (a single value for radios, an array for checkboxes) */
  value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];

  /** Called with the next selected value when an option is toggled */
  onChange?: (value: NoInfer<Value> | NoInfer<Value>[]) => void;
};

/** Props for the presentational RichChoices (controlled, no react-hook-form). */
export type RichChoicesPresentationProps<Value extends string = string> =
  AdditionalRichChoicesProps<Value> &
    Omit<ComponentProps<"fieldset">, keyof AdditionalRichChoicesProps<Value>>;

/** Props for the react-hook-form-bound RichChoices field. */
export type RichChoicesFieldProps<Value extends string = string> = InputProps<
  RichChoicesPresentationProps<Value>
>;

/** Public props of RichChoicesField (wrapped with field chrome and middleware). */
export type RichChoicesFieldComponentProps<Value extends string = string> =
  Omit<
    WrappedComponentProps<RichChoicesFieldProps<NoInfer<Value>>>,
    "Component" | "options" | "value" | "onChange"
  > & {
    /** Choice options with ReactNode labels */
    options: readonly RichChoiceOption<Value>[];
    /** Selected value (a single value for radios, an array for checkboxes) */
    value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
    /** Called with the next selected value when an option is toggled */
    onChange?: (value: NoInfer<Value> | NoInfer<Value>[]) => void;
  };
