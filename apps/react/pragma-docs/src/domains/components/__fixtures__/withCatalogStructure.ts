/**
 * Adds the catalog's structure fields (`subcomponents`, `specializedBies`,
 * `inheritsFroms`, read to leave out parts and family members and to nest
 * them in the side navigation) to every Component record of
 * a captured or synthetic record map, as connections under the catalog
 * operation's storage keys. Empty by default, which is what the live graph
 * answers for the fixture's components apart from Accordion's and Card's
 * subcomponents: Subcomponent records the catalog only reads by URI and
 * which name no catalog component. `inherits` gives listed components one
 * `inheritsFroms` edge, to exercise the family-member rule.
 */

import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";

const withCatalogStructure = (
  records: RecordMap,
  { inherits = {} }: { inherits?: Readonly<Record<string, string>> } = {},
): RecordMap => {
  const added: Record<string, unknown> = {};
  const entries = Object.entries(records).map(([id, record]) => {
    if ((record as { __typename?: string }).__typename !== "Component") {
      return [id, record] as const;
    }
    const subcomponentsId = `client:${id}:subcomponents(first:100)`;
    const specializedBiesId = `client:${id}:specializedBies(first:100)`;
    const inheritsId = `client:${id}:inheritsFroms(first:1)`;
    added[subcomponentsId] = {
      __id: subcomponentsId,
      __typename: "SubcomponentConnection",
      edges: { __refs: [] },
    };
    added[specializedBiesId] = {
      __id: specializedBiesId,
      __typename: "UIBlockConnection",
      edges: { __refs: [] },
    };
    const parent = inherits[id];
    const edgeId = `${inheritsId}:edges:0`;
    added[inheritsId] = {
      __id: inheritsId,
      __typename: "UIBlockConnection",
      edges: { __refs: parent ? [edgeId] : [] },
    };
    if (parent) {
      added[edgeId] = {
        __id: edgeId,
        __typename: "UIBlockEdge",
        node: { __ref: parent },
      };
    }
    return [
      id,
      {
        ...record,
        "subcomponents(first:100)": { __ref: subcomponentsId },
        "specializedBies(first:100)": { __ref: specializedBiesId },
        "inheritsFroms(first:1)": { __ref: inheritsId },
      },
    ] as const;
  });
  return { ...Object.fromEntries(entries), ...added } as RecordMap;
};

export default withCatalogStructure;
