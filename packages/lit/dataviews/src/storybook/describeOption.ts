import type { InputType } from "storybook/internal/types";

/**
 * Describe one option of a private block in its story's docs table: a block
 * is a function that returns a template, of which no docs data is generated.
 * It has no control, since most options are the host's to give; a story that
 * reads one from its args adds its control. Story-only.
 *
 * @param type - The option's type, as the reader is shown it.
 * @param description - What it does.
 * @param more - Its default, and whether the block needs it.
 * @returns The option's `argTypes` entry.
 */
export default function describeOption(
  type: string,
  description: string,
  {
    initial,
    required = false,
  }: { readonly initial?: string; readonly required?: boolean } = {},
): InputType {
  return {
    control: false,
    description,
    type: { name: "other", value: type, required },
    table: {
      type: { summary: type },
      ...(initial === undefined ? {} : { defaultValue: { summary: initial } }),
    },
  };
}
