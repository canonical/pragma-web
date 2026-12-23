<script lang="ts">
  import { Field, Form } from "../lib/pattern/index.js";
  import { createFormState } from "../lib/utils/index.js";

  // A Form whose owner is created inline, as the docs show. An owned Form
  // disables native browser validation on the client so the owner's messages
  // replace the browser's own.
  let {
    onsubmit,
    onSubmit,
  }: {
    onsubmit: (event: SubmitEvent) => void;
    onSubmit: (values: { email?: string }) => void;
  } = $props();
</script>

<Form
  {onsubmit}
  owner={createFormState<{ email?: string }>({
    validate: (values) => ({
      email: values.email ? undefined : "Email is required",
    }),
    onSubmit: (values) => onSubmit(values),
  })}
>
  <Field inputType="email" name="email" label="Email" />
  <button type="submit">Send</button>
</Form>
