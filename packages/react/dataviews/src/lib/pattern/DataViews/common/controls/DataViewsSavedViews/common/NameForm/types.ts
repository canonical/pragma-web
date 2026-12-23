import type { ComponentProps } from "react";

type OwnProps = {
  /** The dialog's and the form's accessible name: what the name is for. */
  readonly label: string;
  /** The submit button's text. */
  readonly submit: string;
  /** The id by which focus finds that button. */
  readonly submitId: string;
  /** The name input's label. */
  readonly nameLabel: string;
  /** The cancel button's text. */
  readonly cancel: string;
  /** The name in the input. */
  readonly name: string;
  /** Why the name was refused, as a sentence, or null. */
  readonly refusal: string | null;
  /** Whether the dialog stands open: it closes once it should not. */
  readonly open: boolean;
  /** Whether a command is in flight; the form cannot submit meanwhile. */
  readonly pending: boolean;
  /** The name was edited. */
  readonly onRename: (name: string) => void;
  /** The name was submitted. */
  readonly onAnswer: () => void;
};

/**
 * Props of the name dialog. The root is a `dialog`, so it extends native
 * dialog props; `children` is excluded, since the dialog renders its own
 * form, and so are `aria-label`, which `label` gives, and `ref`, which the
 * dialog closes itself by.
 */
export type NameFormProps = OwnProps &
  Omit<
    ComponentProps<"dialog">,
    keyof OwnProps | "children" | "aria-label" | "ref"
  >;
