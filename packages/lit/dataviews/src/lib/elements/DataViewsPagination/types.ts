import type { ProvidedProps } from "../../types.js";

/**
 * Properties of the pagination, inside a root or over a provider of its own.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsPaginationProps = ProvidedProps & {
  /**
   * The navigation's accessible name; the messages' `pagination` by default.
   * Attribute `label`.
   */
  label?: string | undefined;
  /**
   * The page sizes offered; 50, 75 and 100 by default. The applied size is
   * always among them, so the select never misreports the window it describes.
   * Property only.
   */
  sizes?: readonly number[] | undefined;
};
