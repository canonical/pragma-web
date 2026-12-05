// Type-checked by svelte-check, never run: each rejection sits beside the
// nearest call that `bindRemoteField` accepts.
import { createRemoteForm } from "../../../testing/index.js";
import bindRemoteField from "./bindRemoteField.js";

type Input = {
  name?: string;
  age?: number;
  agree?: boolean;
  tags?: string[];
};

const form = createRemoteForm<Input>({});

bindRemoteField(form.fields.age, "number");
// @ts-expect-error: a number does not post as text
bindRemoteField(form.fields.age, "text");

bindRemoteField(form.fields.agree, "checkbox");
// @ts-expect-error: a boolean does not post as a select
bindRemoteField(form.fields.agree, "select");

bindRemoteField(form.fields.name, "text");
// @ts-expect-error: search is not a Field inputType
bindRemoteField(form.fields.name, "search");

bindRemoteField(form.fields.tags, "select", { multiple: true });
// @ts-expect-error: an array needs `multiple`
bindRemoteField(form.fields.tags, "select");

bindRemoteField(form.fields.name, "select");
// @ts-expect-error: a single value takes no `multiple`
bindRemoteField(form.fields.name, "select", { multiple: true });

bindRemoteField(form.fields.age, "custom", { type: "number" });
// @ts-expect-error: a custom field names its SvelteKit type
bindRemoteField(form.fields.age, "custom");

bindRemoteField(form.fields.tags, "choices", { multiple: true });
// @ts-expect-error: a checkbox holds no array in Field
bindRemoteField(form.fields.tags, "checkbox", { multiple: true });
