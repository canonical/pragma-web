<script lang="ts" module>
  /** A SvelteKit action's answer: the posted values and the messages. */
  export type ActionAnswer = {
    values?: { name?: string; email?: string };
    errors?: { email?: string };
  };
</script>

<script lang="ts">
  import { fromAction } from "svelte/attachments";
  import { Field, Form } from "../lib/pattern/index.js";
  import type { Enhance } from "./createEnhance.js";

  // A form without an owner, posted to an action: the action's answer comes
  // back through `form`. With `enhance`, it posts in place.
  let { form, enhance }: { form?: ActionAnswer | null; enhance?: Enhance } =
    $props();
</script>

<Form method="POST" {@attach enhance && fromAction(enhance)}>
  <Field name="name" inputType="text" label="Full name" value={form?.values?.name} />
  <Field name="email" inputType="email" label="Email address" value={form?.values?.email} error={form?.errors?.email} />
  <Field name="address.city" inputType="text" label="City" isOptional />
  <Field name="contacts[0].email" inputType="email" label="Contact email" isOptional />
  <button type="submit">Send</button>
</Form>
