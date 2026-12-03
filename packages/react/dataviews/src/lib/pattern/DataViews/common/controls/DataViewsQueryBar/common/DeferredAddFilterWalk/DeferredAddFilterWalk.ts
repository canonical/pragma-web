import { deferPart } from "../../../../../../../utils/index.js";
import type { AddFilterWalkProps } from "../AddFilterWalk/index.js";

/**
 * The sheet's "Add filter" walk, loaded after hydration in a chunk of its
 * own. The sheet opens only once it has loaded, so its focus moves always
 * find it; before scripts there is no walk, and none is drawn until then.
 */
const DeferredAddFilterWalk = deferPart<AddFilterWalkProps>(
  () =>
    import("../AddFilterWalk/index.js").then(
      ({ AddFilterWalk }) => AddFilterWalk,
    ),
  { name: "AddFilterWalk" },
);

export default DeferredAddFilterWalk;
