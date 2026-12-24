/** The server's drawings a page's scripts have still to take over. */
export type TakeOver = {
  /**
   * Count one drawing that is about to be taken over.
   *
   * @returns What ends the wait for it, once.
   */
  readonly hold: () => () => void;
  /**
   * Run something once no drawing is held: now where none is.
   *
   * @returns What gives the wait up.
   */
  readonly wait: (run: () => void) => () => void;
};

/**
 * Keep what must come after a server's page is taken over until every
 * drawing about to be taken over has been: a provider spells its links for
 * a server until something observes it, so the first observation waits for
 * the last first drawing.
 *
 * @returns The count of the drawings held, and what waits for them.
 */
export default function createTakeOver(): TakeOver {
  let held = 0;
  let waiting: (() => void)[] = [];
  return {
    hold() {
      let live = true;
      held += 1;
      return () => {
        if (!live) {
          return;
        }
        live = false;
        held -= 1;
        if (held === 0) {
          const ready = waiting;
          waiting = [];
          for (const run of ready) {
            run();
          }
        }
      };
    },
    wait(run) {
      if (held === 0) {
        run();
        return () => undefined;
      }
      waiting.push(run);
      return () => {
        waiting = waiting.filter((one) => one !== run);
      };
    },
  };
}
