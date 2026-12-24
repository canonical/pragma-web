import rovingContext from "./rovingContext.js";

const [getRoving, , hasRoving] = rovingContext;

/** What a control of a roving composite spreads on its element. */
type RovingItem = {
  readonly tabindex?: 0 | -1;
  readonly "data-control"?: string;
};

/**
 * Make a part one control of the roving composite around it, if there is
 * one: in the tab order only while it holds the stop. It handles no keys and
 * moves no focus: the host does both. Called while the part initialises.
 *
 * @param readId - Reads the control's id, which may change.
 * @returns Whether a composite roves around the part, and the attributes to
 * spread on the control, read as the stop moves; none outside a composite.
 */
export default function readRovingItem(readId: () => string | undefined): {
  readonly roves: boolean;
  readonly attributes: RovingItem;
} {
  const roving = hasRoving() ? getRoving() : undefined;
  return {
    roves: roving !== undefined,
    get attributes(): RovingItem {
      const id = readId();
      if (roving === undefined) return {};
      // A control the host gave no id never holds the stop.
      if (id === undefined) return { tabindex: -1 };
      return {
        tabindex: id === roving.activeItem ? 0 : -1,
        "data-control": id,
      };
    },
  };
}
