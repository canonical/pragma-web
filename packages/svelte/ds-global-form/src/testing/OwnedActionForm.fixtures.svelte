<script lang="ts" module>
  import { z } from "zod";

  /** The rules the page and the action share. */
  export const contactSchema = z.object({
    name: z.string(),
    email: z.email("Enter a valid email"),
  });

  export type ContactInput = z.input<typeof contactSchema>;
</script>

<script lang="ts">
  import type { SubmitFunction } from "@sveltejs/kit";
  import { fromAction } from "svelte/attachments";
  import { Field, Form } from "../lib/pattern/index.js";
  import createFormState from "../lib/utils/owner/createFormState.svelte.js";
  import schemaValidate from "../lib/utils/owner/schemaValidate.js";
  import type { Enhance } from "./createEnhance.js";

  // An owner validates in the browser before `enhance` posts to the action.
  // It is derived from the action's answer, so each answer seeds a fresh one.
  // After a successful post, `afterPost` lets `enhance` reset the form, also
  // resets the owner, or keeps the values.
  let {
    form,
    enhance,
    afterPost = "update",
  }: {
    form?: { values?: ContactInput; errors?: Partial<ContactInput> } | null;
    enhance: Enhance;
    afterPost?: "update" | "reset" | "keep";
  } = $props();

  const owner = $derived(
    createFormState({
      defaultValues: form?.values ?? { name: "", email: "" },
      errors: form?.errors,
      validate: schemaValidate(contactSchema),
    }),
  );

  const callbacks: Record<typeof afterPost, SubmitFunction | undefined> = {
    update: undefined,
    reset: () => async ({ update }) => {
      await update();
      owner.reset();
    },
    keep: () => async ({ update }) => {
      await update({ reset: false });
    },
  };
</script>

<Form method="POST" {owner} {@attach fromAction(enhance, () => callbacks[afterPost])}>
  <Field name="name" inputType="text" label="Full name" isOptional />
  <Field name="email" inputType="text" label="Email address" />
  <button type="submit">Send</button>
</Form>
