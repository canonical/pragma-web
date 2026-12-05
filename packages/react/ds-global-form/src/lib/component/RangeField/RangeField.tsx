import bindField from "../../common/bindField/index.js";
import withWrapper from "../../common/Wrapper/withWrapper.js";
import { RangeControl } from "./common/index.js";
import type { RangeFieldProps } from "./types.js";

/**
 * A numeric field offering both precise entry and a slider for one value.
 *
 * The CANONICAL control is the number input — it carries the field `name`/`id`,
 * takes the react-hook-form binding, and is the target of the field's real
 * `<label for>`. The slider is a JS-only mirror that writes through to it (see
 * `RangeControl` for the full a11y / no-JS rationale; spec DE080).
 * `valueAsNumber` so the registered value is a number, not the string the
 * inputs report. Like the native range input it always has a value, so it is
 * never required: without a registered value it takes its default
 * (`defaultValue`, else the midpoint of `min` and `max` on the nearest step).
 *
 * `import { RangeField } from "@canonical/react-ds-global-form";`
 *
 * @implements ds:global.component.range_field
 */
export default withWrapper<RangeFieldProps>(
  bindField<RangeFieldProps>(RangeControl, "native", {
    additionalRegisterProps: { valueAsNumber: true },
    isAlwaysFilled: true,
  }),
);
