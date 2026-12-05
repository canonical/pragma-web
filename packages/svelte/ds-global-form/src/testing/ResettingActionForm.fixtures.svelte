<script lang="ts">
  import { fromAction } from "svelte/attachments";
  import { Field, Form } from "../lib/pattern/index.js";
  import createFormState from "../lib/utils/owner/createFormState.svelte.js";
  import type { Enhance } from "./types.js";

  // An owner created once, posted through `enhance`, which resets the form
  // after a success. It prints its values, so a test can check that every
  // field writes the default the reset restored back to the owner.
  let { enhance }: { enhance: Enhance } = $props();

  const owner = createFormState<{
    name?: string;
    fruit?: string[];
    volume?: number;
  }>({ defaultValues: { name: "", fruit: ["apple"] } });
</script>

<Form method="POST" {owner} {@attach fromAction(enhance)}>
  <Field inputType="text" name="name" label="Name" isOptional />
  <Field
    inputType="select"
    name="fruit"
    label="Fruit"
    multiple
    options={[
      { value: "apple", label: "Apple" },
      { value: "banana", label: "Banana" },
      { value: "cherry", label: "Cherry" },
    ]}
  />
  <Field inputType="range" name="volume" label="Volume" min={0} max={10} />
  <button type="submit">Send</button>
</Form>
<output data-testid="values">{JSON.stringify(owner.values)}</output>
