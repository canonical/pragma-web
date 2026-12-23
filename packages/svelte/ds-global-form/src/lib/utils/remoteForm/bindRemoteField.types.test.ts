// Type-checked by svelte-check, never run: each rejection sits beside the
// nearest call that `bindRemoteField` accepts.
import { createRemoteForm } from "../../../testing/index.js";
import bindRemoteField from "./bindRemoteField.js";

type Plan = "basic" | "pro";

type Input = {
  name?: string;
  age?: number;
  agree?: boolean;
  tags?: string[];
  avatar?: File;
  photos?: File[];
  plan?: Plan;
  plans?: Plan[];
};

const form = createRemoteForm<Input>({});

bindRemoteField(form.fields.age, "number");
bindRemoteField(form.fields.age, "number", { defaultValue: 36 });
// @ts-expect-error: a number does not post as text
bindRemoteField(form.fields.age, "text");
// @ts-expect-error: a number field rejects a string defaultValue
bindRemoteField(form.fields.age, "number", { defaultValue: "36" });

bindRemoteField(form.fields.agree, "checkbox");
bindRemoteField(form.fields.agree, "checkbox", { defaultValue: true });
bindRemoteField(form.fields.agree, "switch", { defaultValue: false });
// @ts-expect-error: a boolean does not post as a select
bindRemoteField(form.fields.agree, "select");
// @ts-expect-error: a boolean field rejects a string defaultValue
bindRemoteField(form.fields.agree, "checkbox", { defaultValue: "true" });

bindRemoteField(form.fields.name, "text");
bindRemoteField(form.fields.name, "text", { defaultValue: "Ada" });
// @ts-expect-error: search is not a Field inputType
bindRemoteField(form.fields.name, "search");
// @ts-expect-error: a string field rejects a numeric defaultValue
bindRemoteField(form.fields.name, "text", { defaultValue: 42 });

bindRemoteField(form.fields.tags, "select", { multiple: true });
bindRemoteField(form.fields.tags, "select", {
  multiple: true,
  defaultValue: ["a"],
});
// @ts-expect-error: an array needs `multiple`
bindRemoteField(form.fields.tags, "select");
bindRemoteField(form.fields.tags, "select", {
  multiple: true,
  // @ts-expect-error: an array field rejects a scalar defaultValue
  defaultValue: "a",
});

bindRemoteField(form.fields.name, "select");
bindRemoteField(form.fields.name, "select", { defaultValue: "a" });
// @ts-expect-error: a single value takes no `multiple`
bindRemoteField(form.fields.name, "select", { multiple: true });

bindRemoteField(form.fields.age, "custom", { type: "number" });
bindRemoteField(form.fields.age, "custom", { type: "number", defaultValue: 5 });
// @ts-expect-error: a custom field names its SvelteKit type
bindRemoteField(form.fields.age, "custom");
bindRemoteField(form.fields.age, "custom", {
  type: "number",
  // @ts-expect-error: a custom field rejects a mismatched defaultValue
  defaultValue: "5",
});

bindRemoteField(form.fields.tags, "choices", { multiple: true });
// @ts-expect-error: a checkbox holds no array in Field
bindRemoteField(form.fields.tags, "checkbox", { multiple: true });

bindRemoteField(form.fields.avatar, "file");
// @ts-expect-error: a file input takes no defaultValue
bindRemoteField(form.fields.avatar, "file", {
  defaultValue: new File([], "a.txt"),
});

bindRemoteField(form.fields.photos, "file", { multiple: true });
bindRemoteField(form.fields.photos, "file", {
  multiple: true,
  // @ts-expect-error: a multiple file input takes no defaultValue
  defaultValue: [],
});

bindRemoteField(form.fields.plan, "select");
bindRemoteField(form.fields.plan, "choices");
bindRemoteField(form.fields.plan, "rich-choices");
bindRemoteField(form.fields.plans, "select", { multiple: true });
bindRemoteField(form.fields.plans, "choices", { multiple: true });
bindRemoteField(form.fields.plans, "rich-choices", { multiple: true });
// @ts-expect-error: an array of union literals still requires `multiple`
bindRemoteField(form.fields.plans, "choices");
// @ts-expect-error: a union literal string does not post as a number
bindRemoteField(form.fields.plan, "number");
