import type { ComboboxList, ListOption } from "@canonical/ds-utils";
import type { ComponentProps, HTMLAttributes } from "react";

/**
 * The arguments of `useCombobox`: the options, what to do with one that is
 * chosen, and what may be left out.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export type UseComboboxProps<TOption extends ListOption> = [
  /** The options as drawn, in order, those of every group in one array. */
  options: readonly TOption[],
  /**
   * Called with the option chosen. In a list that takes several, that is also
   * an option already selected, which the caller then removes.
   */
  onChoose: (option: TOption) => void,
  /** Which options read as selected, and whether several can be. */
  config?: Pick<ComboboxList, "selected" | "isMultiple">,
];

/**
 * Props for the element that holds the options. A label is required, because
 * the list is announced by it. The hook sets the `id` and the `role`.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export type ComboboxListProps = Omit<
  HTMLAttributes<HTMLElement>,
  "id" | "role"
> &
  ({ "aria-label": string } | { "aria-labelledby": string });

/**
 * What `useCombobox` returns.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export type UseComboboxResult<TOption extends ListOption> = {
  /** Whether the list is open. It can be, and have no options to show. */
  readonly isOpen: boolean;
  /** The option that Enter would choose, for the caller to mark. */
  readonly activeOption: TOption | null;
  /** Open the list with no option active. */
  readonly open: () => void;
  /** Close the list. */
  readonly close: () => void;
  /** Get the props of the text field from the caller's own. */
  readonly getInputProps: (
    props?: ComponentProps<"input">,
  ) => ComponentProps<"input">;
  /**
   * Get the props of the element that holds the options from the caller's own.
   * The caller hides it while the list is closed, and sets any `ref` on the
   * element itself.
   */
  readonly getListProps: (
    props: ComboboxListProps,
  ) => HTMLAttributes<HTMLElement>;
  /**
   * Get the attributes of an option's element. They are plain values, so a
   * memoised row is drawn again only when they change.
   */
  readonly getOptionProps: (option: TOption) => HTMLAttributes<HTMLElement>;
};
