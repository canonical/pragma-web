import type React from "react";
import bindField from "../../common/bindField/index.js";
import withWrapper from "../../common/Wrapper/withWrapper.js";
import { RangeControl } from "./common/index.js";
import type { RangeFieldProps } from "./types.js";

const WrappedRangeField = withWrapper<RangeFieldProps>(
  bindField<RangeFieldProps>(RangeControl, "native", {
    additionalRegisterProps: { valueAsNumber: true },
  }),
);

/**
 * A numeric field offering both precise entry and a slider for one value.
 *
 * The CANONICAL control is the number input — it carries the field `name`/`id`,
 * takes the react-hook-form binding, and is the target of the field's real
 * `<label for>`. The slider is a JS-only mirror that writes through to it (see
 * `RangeControl` for the full a11y / no-JS rationale).
 * `valueAsNumber` so the registered value is a number, not the string the
 * inputs report.
 *
 * `import { RangeField } from "@canonical/react-ds-global-form";`
 *
 * @implements ds:global.component.range_field
 */
const RangeField = (
  props: React.ComponentProps<typeof WrappedRangeField>,
): React.ReactElement => (
  <WrappedRangeField
    {...props}
    sliderLabel={
      props.sliderLabel ?? (props.label ? `${props.label} (slider)` : undefined)
    }
  />
);

export default RangeField;
