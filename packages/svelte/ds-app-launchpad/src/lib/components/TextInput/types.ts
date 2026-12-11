import type { ModifierFamily } from "@canonical/ds-types";
import type { TextInputPrimitiveProps } from "../common/index.js";

export interface TextInputProps extends TextInputPrimitiveProps {
  severity?: ModifierFamily<"severity">;
  density?: ModifierFamily<"density">;
}
