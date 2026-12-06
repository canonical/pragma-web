/* @canonical/generator-ds 0.9.0-experimental.12 */

import type { ComponentProps } from "react";
import type { DiffChangeType } from "../../types.js";

type OwnProps = {
  /** The type of change this marker represents. */
  changeType: DiffChangeType;
};

export type SimpleChangeMarkerProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps>;
