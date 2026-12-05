import type { FieldInputType, KitInputType } from "./types.js";

/**
 * The SvelteKit input type each `Field` `inputType` posts as, which gives the
 * posted name its prefix: `n:` for a number, `b:` for a checkbox. A textarea
 * posts as text; a choice group as a radio; a phone number as a `tel`. A
 * custom field names its own type.
 */
export const REMOTE_INPUT_TYPES = {
  text: "text",
  email: "email",
  tel: "tel",
  url: "url",
  password: "password",
  number: "number",
  checkbox: "checkbox",
  switch: "checkbox",
  hidden: "hidden",
  range: "range",
  rating: "number",
  select: "select",
  combobox: "select",
  choices: "radio",
  textarea: "text",
  date: "date",
  time: "time",
  datetime: "datetime-local",
  file: "file",
  color: "color",
  phone: "tel",
  "rich-choices": "radio",
  custom: null,
} as const satisfies Record<FieldInputType, KitInputType | null>;

/**
 * The SvelteKit input type of each `Field` `inputType` that can hold several
 * values, when it does: the posted name ends in `[]`.
 */
export const REMOTE_MULTIPLE_INPUT_TYPES = {
  select: "select multiple",
  combobox: "select multiple",
  choices: "checkbox",
  "rich-choices": "checkbox",
  file: "file multiple",
} as const satisfies Partial<Record<FieldInputType, KitInputType>>;
