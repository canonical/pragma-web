interface ViewTransitionLike {
  readonly ready?: Promise<void>;
  readonly finished?: Promise<void>;
}

interface ViewTransitionDocumentLike {
  startViewTransition?(
    update: () => void | Promise<void>,
  ): ViewTransitionLike | undefined;
}

/**
 * Intentional no-op `.catch()` handler for a transition's `ready` promise.
 *
 * The browser rejects it when it skips the animation, as when a second
 * navigation follows at once.  The update itself still runs, so nothing is
 * lost but the animation.
 */
function ignoreSkippedTransition(_error: unknown): void {}

/** Wrap route updates in document.startViewTransition when available. */
export default class ViewTransitionManager {
  readonly #document: ViewTransitionDocumentLike;

  constructor(documentLike: ViewTransitionDocumentLike) {
    this.#document = documentLike;
  }

  async run(update: () => void | Promise<void>): Promise<void> {
    if (!this.#document.startViewTransition) {
      await update();
      return;
    }

    let updateResult: Promise<void> | void | null = null;
    const transition = this.#document.startViewTransition(() => {
      updateResult = update();
      return updateResult;
    });

    transition?.ready?.catch(ignoreSkippedTransition);

    if (updateResult !== null) {
      await updateResult;
    }

    await transition?.finished;
  }
}
