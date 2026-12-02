import type { ActionResult, SubmitFunction } from "@sveltejs/kit";

/** SvelteKit's `enhance` action, as `fromAction` takes it. */
export type Enhance = (
  form: HTMLFormElement,
  submit?: SubmitFunction,
) => { destroy(): void };

/**
 * Stands in for SvelteKit's `enhance`, which needs a SvelteKit app: on a
 * submit no earlier listener stopped, it stops the post, records the form's
 * entries, answers them with `respond` in place of the action, and resets the
 * form after a success unless the callback's `update` says `reset: false`,
 * then hands the answer to `apply`, as `applyAction` updates `form`.
 * Like `enhance`, it listens in the bubble phase, after the form's owner.
 */
export default function createEnhance<Answer = Record<string, unknown>>(
  respond: (data: FormData) => ActionResult,
  apply: (answer: Answer | undefined) => unknown = () => {},
) {
  const posts: Record<string, FormDataEntryValue>[] = [];
  const applied: (Answer | undefined)[] = [];
  const enhance: Enhance = (form, submit) => {
    const handleSubmit = async (event: SubmitEvent) => {
      event.preventDefault();
      const formData = new FormData(form, event.submitter);
      posts.push(Object.fromEntries(formData));
      const callback = await submit?.({
        action: new URL(form.action),
        cancel: () => {},
        controller: new AbortController(),
        formData,
        formElement: form,
        submitter: event.submitter,
      });
      const result = respond(formData);
      const update = async ({ reset = true } = {}) => {
        if (result.type === "success" && reset)
          HTMLFormElement.prototype.reset.call(form);
        const answer =
          result.type === "success" || result.type === "failure"
            ? (result.data as Answer | undefined)
            : undefined;
        await apply(answer);
        applied.push(answer);
      };
      await (callback ?? update)({
        action: new URL(form.action),
        formData,
        formElement: form,
        update,
        result,
      } as never);
    };
    form.addEventListener("submit", handleSubmit);
    return { destroy: () => form.removeEventListener("submit", handleSubmit) };
  };
  return { enhance, posts, applied };
}
