import {
  Description,
  Error as FieldError,
  Label,
} from "../../subcomponent/Field/index.js";
import { default as FieldRoot } from "./Field.svelte";

const Field = FieldRoot as typeof FieldRoot & {
  /** Field label chrome, also exported tree-shakeably as `FieldLabel`. */
  Label: typeof Label;
  /** Field description chrome, also exported tree-shakeably as `FieldDescription`. */
  Description: typeof Description;
  /** Field error chrome, also exported tree-shakeably as `FieldError`. */
  Error: typeof FieldError;
};
Field.Label = Label;
Field.Description = Description;
Field.Error = FieldError;

export type * from "./types.js";
export { Field };
