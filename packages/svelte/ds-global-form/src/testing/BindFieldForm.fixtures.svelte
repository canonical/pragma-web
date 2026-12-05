<script lang="ts">
  import { Field, Form } from "../lib/pattern/index.js";
  import { bindField, type FormOwner } from "../lib/utils/index.js";

  // A plain Form whose one field binds to an owner by hand.
  let { owner }: { owner: FormOwner<{ email: string }> } = $props();
</script>

<Form>
  <Field
    inputType="email"
    name="email"
    label="Email"
    bind:value={() => owner.values.email, (value) => owner.setValue("email", value)}
    {...bindField(owner, "email")}
  />
</Form>
