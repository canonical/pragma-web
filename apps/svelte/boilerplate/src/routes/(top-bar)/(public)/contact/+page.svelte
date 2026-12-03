<script lang="ts">
  import { fromAction } from "svelte/attachments";
  import { enhance } from "$app/forms";
  import ContactPage from "../../../../domains/contact/ContactPage.svelte";
  import type { PageProps } from "./$types";

  let { form }: PageProps = $props();

  /**
   * Posts the form to the action in place. Logs the values the action
   * accepted, as the React app logs a submit, and keeps them in the form,
   * which `enhance` would otherwise reset.
   */
  const post = fromAction(enhance, () => () => async ({ result, update }) => {
    if (result.type === "success")
      console.log("Form submitted:", result.data?.values);
    await update({ reset: false });
  });
</script>

<ContactPage {form} {post} />
