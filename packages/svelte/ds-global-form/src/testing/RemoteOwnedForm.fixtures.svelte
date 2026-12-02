<script lang="ts" module>
  /** The input of the remote form `RemoteOwnedForm` owns its fields with. */
  export type RemoteOwnedInput = {
    name?: string;
    nickname?: string;
    age?: number;
    address?: { city?: string };
    contacts?: { email?: string }[];
  };
</script>

<script lang="ts">
  import type { RemoteFormFields } from "@sveltejs/kit";
  import { Field, Form } from "../lib/pattern/index.js";
  import bindRemoteForm from "../lib/utils/remoteForm/bindRemoteForm.js";

  // A Form owned by a remote form's fields: the fields bind by name, nested
  // ones too, and the number field takes the name SvelteKit posts.
  let { fields }: { fields: RemoteFormFields<RemoteOwnedInput> } = $props();

  const owner = bindRemoteForm({
    get fields() {
      return fields;
    },
  });
</script>

<Form {owner}>
  <Field inputType="text" name="name" label="Name" />
  <Field inputType="text" name="nickname" label="Nickname" isOptional condition={(values) => values.name === "Ada"} />
  <Field inputType="number" name={fields.age.as("number").name} label="Age" />
  <Field inputType="text" name="address.city" label="City" />
  <Field inputType="email" name="contacts[0].email" label="Contact email" />
</Form>
