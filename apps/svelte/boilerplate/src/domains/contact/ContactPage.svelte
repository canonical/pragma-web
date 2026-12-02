<script lang="ts">
  import { Button } from "@canonical/svelte-ds-global";
  import {
    createFormState,
    Field,
    Form,
  } from "@canonical/svelte-ds-global-form";
  import type { Attachment } from "svelte/attachments";
  import formatDocumentTitle from "../../formatDocumentTitle.js";
  import { createAppTranslator, getLocaleSource } from "../../i18n/index.js";
  import type { ContactErrors, ContactValues } from "./types.js";
  import { validateContact } from "./validateContact.js";

  let {
    form,
    post,
    onSubmit,
  }: {
    /** The action's answer to the last post: the values and their errors. */
    form?: { values?: ContactValues; errors?: ContactErrors } | null;
    /** Posts a valid form to the page's action in place, such as `enhance`. */
    post?: Attachment<HTMLFormElement>;
    /** Handles a valid submit instead of posting, where there is no action. */
    onSubmit?: (values: ContactValues) => void;
  } = $props();

  const locale = getLocaleSource();
  const t = $derived(createAppTranslator($locale));
  const subjects = $derived([
    { value: "general", label: t("contact.subjectGeneral") },
    { value: "support", label: t("contact.subjectSupport") },
    { value: "feedback", label: t("contact.subjectFeedback") },
  ]);

  // Each answer of the action seeds a fresh owner, so the server's values and
  // errors show with JavaScript or without it. The owner validates with the
  // action's own rules before the form posts.
  const owner = $derived(
    createFormState<ContactValues>({
      defaultValues: form?.values ?? {
        name: "",
        email: "",
        subject: "general",
        message: "",
      },
      errors: form?.errors,
      validate: validateContact,
      onSubmit,
    }),
  );

  /** The translated message of a field's error, which holds a catalog key. */
  const errorOf = (name: keyof ContactValues) => {
    const key = (owner.errors as ContactErrors)[name];
    return key ? t(key) : undefined;
  };
</script>

<svelte:head><title>{formatDocumentTitle(t("contact.title"))}</title></svelte:head>

<section aria-labelledby="contact-title">
  <h1 id="contact-title">{t("contact.heading")}</h1>
  <Form method="post" {owner} {@attach post}>
    <Field inputType="text" label={t("contact.name")} name="name" />
    <Field error={errorOf("email")} inputType="text" label={t("contact.email")} name="email" />
    <Field inputType="select" label={t("contact.subject")} name="subject" options={subjects} />
    <Field description={t("contact.messageHint")} inputType="textarea" label={t("contact.message")} name="message" />
    <Button type="submit">{t("contact.send")}</Button>
  </Form>
</section>

<!-- @component
The contact form. Its owner validates the email before the form posts, with
the rules the page's action uses, and is seeded from the action's answer, so
the action's values and errors show with JavaScript or without it. With `post`
(SvelteKit's `enhance`), a valid form posts to the action in place; with
`onSubmit`, a valid submit is handled instead of posted, as in the SPA, which
has no action. Without JavaScript the form posts natively and the action
validates the same way.
-->
