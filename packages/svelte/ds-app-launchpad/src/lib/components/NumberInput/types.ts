import type { ModifierFamily } from "@canonical/ds-types";
import type { NumberInputPrimitiveProps } from "../common/index.js";

export interface NumberInputProps
  extends Omit<NumberInputPrimitiveProps, "type"> {
  severity?: ModifierFamily<"severity">;
  density?: ModifierFamily<"density">;
}
