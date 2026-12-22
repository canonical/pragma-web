import type { GetDataViews } from "../types/api/scope.js";
import { getScope, hasScope } from "./context.js";

/** The enclosing root's scope, typed by its collection. */
const getDataViews: GetDataViews = (collection) => {
  if (!hasScope()) {
    throw new Error("getDataViews must be used inside a DataViews root");
  }
  const scope = getScope();
  if (scope.collection !== collection) {
    throw new Error(
      "getDataViews was passed a collection that is not the enclosing root's",
    );
  }
  return scope as never;
};

export default getDataViews;
