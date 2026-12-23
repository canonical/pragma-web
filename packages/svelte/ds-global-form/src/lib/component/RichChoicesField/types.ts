import type { HTMLFieldsetAttributes } from "svelte/elements";
import type { FieldChromeProps } from "../../common/types.js";
import type { Adornment, GroupAriaProps } from "../../subcomponent/types.js";

/** A rich choice: its label is text or a snippet (card, icon, …). */
export type RichChoiceOption<Value extends string = string> = {
  value: Value;
  /** Freely shaped label content. */
  label: Adornment;
  disabled?: boolean;
};

type RichChoicesOwnProps<Value extends string = string> = {
  /** Field name shared by every option input in the group. */
  name: string;
  /** Choice options. */
  options: readonly RichChoiceOption<Value>[];
  /** Allow several selections (checkboxes) instead of one (radios). */
  isMultiple?: boolean;
  /** Whether all options are disabled. */
  disabled?: boolean;
  /** Whether a selection is required (applied to radio inputs in single-choice mode). */
  required?: boolean;
  /**
   * The selected value: a single value for radios, or an array for checkboxes.
   * Bindable.
   */
  value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
};

/** Props for the presentational RichChoices group. */
export type RichChoicesProps<Value extends string = string> = Omit<
  HTMLFieldsetAttributes,
  keyof RichChoicesOwnProps<Value>
> &
  RichChoicesOwnProps<Value>;

/** Props for the RichChoicesField: field chrome plus the RichChoices props. */
export type RichChoicesFieldProps<Value extends string = string> =
  FieldChromeProps &
    Omit<
      RichChoicesProps<Value>,
      "id" | "class" | "style" | "name" | "required" | keyof GroupAriaProps
    > & {
      /** Where the description sits: above the options or below them. */
      descriptionPosition?: "leading" | "trailing";
    };
