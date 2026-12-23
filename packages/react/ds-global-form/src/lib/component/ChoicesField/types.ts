/* @canonical/generator-ds 0.9.0-experimental.9 */

import type { ComponentProps } from "react";
import type { InputProps, WrappedComponentProps } from "../../common/types.js";
import type { OptionsProps } from "../../subcomponent/types.js";

type AdditionalChoicesProps<Value extends string = string> =
  OptionsProps<Value> & {
    /** Field name shared by every option input in the group */
    name: string;

    /** Whether the select should allow multiple selections. Is enabled, will be represented as a set of checkboxes, otherwise, radios */
    isMultiple?: boolean;

    /** Whether the input is disabled */
    disabled?: boolean;

    /** Whether a selection is required (applied to radio inputs in single-choice mode) */
    required?: boolean;

    /**
     * Layout of the option group:
     *  - "inline" (default): options wrap horizontally, each as wide as its content
     *  - "stacked": one option per line
     *  - "columns": a grid of equal-width columns (see {@link columns})
     */
    layout?: "inline" | "stacked" | "columns";

    /**
     * Number of equal-width columns when `layout="columns"`. Defaults to 2.
     * Ignored in the other layouts.
     */
    columns?: number;

    /** Selected value (a single value for radios, an array for checkboxes) */
    value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];

    /** Called with the next selected value when an option is toggled */
    onChange?: (value: NoInfer<Value> | NoInfer<Value>[]) => void;
  };

/** Props for the presentational Choices (controlled, no react-hook-form). */
export type ChoicesPresentationProps<Value extends string = string> =
  AdditionalChoicesProps<Value> &
    Omit<ComponentProps<"fieldset">, keyof AdditionalChoicesProps<Value>>;

/** Props for the react-hook-form-bound Choices field. */
export type ChoicesFieldProps<Value extends string = string> = InputProps<
  ChoicesPresentationProps<Value>
>;

/** Public props of ChoicesField (wrapped with field chrome and middleware). */
export type ChoicesFieldComponentProps<Value extends string = string> = Omit<
  WrappedComponentProps<ChoicesFieldProps<NoInfer<Value>>>,
  "Component" | "options" | "value" | "onChange"
> &
  OptionsProps<Value> & {
    /** Selected value (a single value for radios, an array for checkboxes) */
    value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
    /** Called with the next selected value when an option is toggled */
    onChange?: (value: NoInfer<Value> | NoInfer<Value>[]) => void;
  };
