import scriptedContext from "./scriptedContext.js";

const [getScripted, setScripted, hasScripted] = scriptedContext;

/**
 * Whether scripts have taken over, for a part that draws another thing before
 * they do. A root knows, and tells its parts. Outside one, the outermost part
 * that asks finds out for all inside it, so a part created later, which has
 * no server's page to match, is told at once. Called while the part
 * initialises.
 *
 * @returns The answer, read as it changes.
 */
export default function useScripted(): { readonly scripted: boolean } {
  if (hasScripted()) return getScripted();
  let scripted = $state(false);
  // Says, once, that scripts have taken over. It runs after the first
  // drawing, which shows what a server drew.
  $effect(() => {
    scripted = true;
  });
  const own = {
    get scripted() {
      return scripted;
    },
  };
  setScripted(own);
  return own;
}
