import type { ProvidedProps } from "../../types.js";

/**
 * Properties of the pagination, inside a root or over a provider of its own.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsPaginationProps = ProvidedProps & {
  /** Its name; the messages' `pagination` by default. Attribute `label`. */
  label?: string | undefined;
  /**
   * The page sizes offered, and always the applied one; 50, 75 and 100 by
   * default. Property only.
   */
  sizes?: readonly number[] | undefined;
};
