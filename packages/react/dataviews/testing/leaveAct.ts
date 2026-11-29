import { onTestFinished } from "vitest";

/**
 * Leave act for the rest of the test. Out of act, an input event commits
 * within its dispatch and a click in a microtask, while deferred work waits
 * for the scheduler, so a test can act while the old rows are on screen.
 *
 * @note Impure: clears `IS_REACT_ACT_ENVIRONMENT` until the test ends.
 */
export default function leaveAct(): void {
  const scope = globalThis as {
    IS_REACT_ACT_ENVIRONMENT?: boolean | undefined;
  };
  const acting = scope.IS_REACT_ACT_ENVIRONMENT;
  scope.IS_REACT_ACT_ENVIRONMENT = false;
  onTestFinished(() => {
    scope.IS_REACT_ACT_ENVIRONMENT = acting;
  });
}
