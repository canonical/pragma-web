import { userEvent } from "storybook/test";

/**
 * Type a text over all a field holds, as a reader who selects it first does.
 * Testing Library's `clear` asks the document which element has the focus,
 * and the document names only the host of a field inside a shadow root.
 * Story-only.
 *
 * @param field - The field, in a shadow root or not.
 * @param text - What is typed in place of its text.
 */
export default async function replaceText(
  field: HTMLInputElement,
  text: string,
): Promise<void> {
  await userEvent.type(field, text, {
    initialSelectionStart: 0,
    initialSelectionEnd: field.value.length,
  });
}
