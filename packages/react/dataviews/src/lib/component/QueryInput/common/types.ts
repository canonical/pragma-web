/**
 * One suggestion.
 *
 * @experimental Its block is a draft; the props may change.
 */
export type QueryInputOption = {
  /** The option's id, which `onOptionSelect` receives. */
  id: string;
  /** The text shown. */
  label: string;
  /** The spoken name when it differs from the label. */
  name?: string | undefined;
  /** A hint after the label, such as a count, read as part of the name. */
  hint?: string | null | undefined;
  /** Shown but never chosen. */
  disabled?: boolean | undefined;
  /** The option already held: shown bold and never chosen. */
  current?: boolean | undefined;
  /** Consecutive options with different groups are divided by a line. */
  group?: string | undefined;
};
