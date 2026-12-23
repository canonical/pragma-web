import type { GetDataViews } from "../../types/api/scope.js";
import { getRoot } from "./context.js";
import createScope from "./createScope.js";

/** The enclosing root's scope, typed by its collection. */
const getDataViews: GetDataViews = (collection) => {
  const root = getRoot();
  // By reference: the witness proves the types the cast below restores.
  if ((root.provider.collection as object) !== collection) {
    throw new Error(
      "getDataViews was passed a collection that is not the enclosing root's",
    );
  }
  return createScope(root) as never;
};

export default getDataViews;
