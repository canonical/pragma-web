<script lang="ts">
  import { Field, Form } from "../lib/pattern/index.js";
  import { bindRemoteForm } from "../lib/utils/index.js";
  import type { RemoteFormFields, RemoteOwnedInput } from "./types.js";

  // A Form owned by a remote form's fields: the fields bind by name, nested
  // ones too, and the number field takes the name SvelteKit posts.
  let {
    fields,
    formId,
    onsubmit,
  }: {
    fields: RemoteFormFields<RemoteOwnedInput>;
    formId?: string;
    onsubmit?: (event: SubmitEvent) => void;
  } = $props();

  const owner = bindRemoteForm({
    get fields() {
      return fields;
    },
  });

  const withFormId = (name: string) =>
    formId !== undefined && !name.includes("/") ? `${name}/${formId}` : name;
</script>

<Form
  {owner}
  onsubmit={(event) => {
    event.preventDefault();
    onsubmit?.(event);
  }}
>
  <Field inputType="text" name={withFormId("name")} label="Name" />
  <Field
    inputType="text"
    name={withFormId("nickname")}
    label="Nickname"
    isOptional
    condition={(values) => values.name === "Ada"}
  />
  <Field
    inputType="number"
    name={withFormId(fields.age.as("number").name)}
    label="Age"
  />
  <Field inputType="text" name={withFormId("address.city")} label="City" />
  <Field
    inputType="email"
    name={withFormId("contacts[0].email")}
    label="Contact email"
  />
</Form>
