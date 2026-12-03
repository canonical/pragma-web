<script lang="ts">
  import ContactPage from "../../../../../domains/contact/ContactPage.svelte";
  import type { ContactValues } from "../../../../../domains/contact/types.js";

  /** The SPA has no action to post to: a valid submit logs, as in React. */
  const logSubmitted = (values: ContactValues) =>
    console.log("Form submitted:", values);
</script>

<ContactPage onSubmit={logSubmitted} />
