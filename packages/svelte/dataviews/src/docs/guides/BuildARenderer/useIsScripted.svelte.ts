/**
 * Whether scripts have taken over the page: false on a server and in the
 * first drawing in a browser, which must match the server's, and true after.
 * A renderer reads it before it draws a control that only a script can drive,
 * so the server's markup has no dead buttons. Called while a component
 * initialises.
 *
 * @returns The answer, live, at `current`.
 */
export default function useIsScripted(): { readonly current: boolean } {
  let isScripted = $state(false);
  // Runs once, after the first drawing, and never on a server.
  $effect(() => {
    isScripted = true;
  });
  return {
    get current() {
      return isScripted;
    },
  };
}
