import type { HTMLFieldsetAttributes } from "svelte/elements";
import type { FieldChromeProps } from "../../common/types.js";
import type { GroupAriaProps, OptionsProps } from "../../subcomponent/types.js";

type ChoicesOwnProps<Value extends string = string> = OptionsProps<Value> & {
  /** Field name shared by every option input in the group. */
  name: string;
  /** Allow several selections, rendered as checkboxes instead of radios. */
  isMultiple?: boolean;
  /** Whether the group is disabled. */
  disabled?: boolean;
  /** Whether a selection is required (applied to radio inputs in single-choice mode). */
  required?: boolean;
  /**
   * Layout of the option group:
   *  - "inline" (default): options wrap horizontally, each as wide as its content
   *  - "stacked": one option per line
   *  - "columns": a grid of equal-width columns (see `columns`)
   */
  layout?: "inline" | "stacked" | "columns";
  /** Number of equal-width columns when `layout="columns"`. */
  columns?: number;
  /**
   * The selected value: a single value for radios, or an array for checkboxes.
   * Bindable.
   */
  value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
};

/** Props for the presentational Choices group. */
export type ChoicesProps<Value extends string = string> = Omit<
  HTMLFieldsetAttributes,
  keyof ChoicesOwnProps<Value>
> &
  ChoicesOwnProps<Value>;

/** Props for the ChoicesField: field chrome plus the Choices props. */
export type ChoicesFieldProps<Value extends string = string> =
  FieldChromeProps &
    Omit<
      ChoicesProps<Value>,
      "id" | "class" | "style" | "name" | "required" | keyof GroupAriaProps
    > & {
      /** Where the description sits: above the options or below them. */
      descriptionPosition?: "leading" | "trailing";
    };
