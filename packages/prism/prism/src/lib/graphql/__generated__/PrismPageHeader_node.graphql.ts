/**
 * @generated SignedSource<<2c053e50927532c24f39f8b857780a96>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ReaderFragment } from 'relay-runtime';
import type { FragmentRefs } from "relay-runtime";
export type PrismPageHeader_node$data = {
  readonly _meta: {
    readonly curie: string;
    readonly slots: {
      readonly category: string;
      readonly description: string | null | undefined;
      readonly label: string;
      readonly location: {
        readonly " $fragmentSpreads": FragmentRefs<"PrismFact_fact">;
      } | null | undefined;
      readonly parent: {
        readonly node: {
          readonly _meta: {
            readonly slots: {
              readonly parent: {
                readonly node: {
                  readonly _meta: {
                    readonly slots: {
                      readonly parent: {
                        readonly node: {
                          readonly uri: string;
                          readonly " $fragmentSpreads": FragmentRefs<"PrismChip_node">;
                        } | null | undefined;
                      } | null | undefined;
                    };
                  };
                  readonly uri: string;
                  readonly " $fragmentSpreads": FragmentRefs<"PrismChip_node">;
                } | null | undefined;
              } | null | undefined;
            };
          };
          readonly uri: string;
          readonly " $fragmentSpreads": FragmentRefs<"PrismChip_node">;
        } | null | undefined;
      } | null | undefined;
      readonly status: {
        readonly " $fragmentSpreads": FragmentRefs<"PrismFact_fact">;
      } | null | undefined;
      readonly version: {
        readonly " $fragmentSpreads": FragmentRefs<"PrismFact_fact">;
      } | null | undefined;
    };
  };
  readonly uri: string;
  readonly " $fragmentSpreads": FragmentRefs<"PrismClasses_node">;
  readonly " $fragmentType": "PrismPageHeader_node";
};
export type PrismPageHeader_node$key = {
  readonly " $data"?: PrismPageHeader_node$data;
  readonly " $fragmentSpreads": FragmentRefs<"PrismPageHeader_node">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "uri",
  "storageKey": null
},
v1 = [
  {
    "args": null,
    "kind": "FragmentSpread",
    "name": "PrismFact_fact"
  }
],
v2 = {
  "args": null,
  "kind": "FragmentSpread",
  "name": "PrismChip_node"
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "PrismPageHeader_node",
  "selections": [
    (v0/*:: as any*/),
    {
      "args": null,
      "kind": "FragmentSpread",
      "name": "PrismClasses_node"
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "EntityMeta",
      "kind": "LinkedField",
      "name": "_meta",
      "plural": false,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "curie",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "EntitySlots",
          "kind": "LinkedField",
          "name": "slots",
          "plural": false,
          "selections": [
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "label",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "category",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "description",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "concreteType": "EntityFact",
              "kind": "LinkedField",
              "name": "location",
              "plural": false,
              "selections": (v1/*:: as any*/),
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "concreteType": "EntityFact",
              "kind": "LinkedField",
              "name": "version",
              "plural": false,
              "selections": (v1/*:: as any*/),
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "concreteType": "EntityFact",
              "kind": "LinkedField",
              "name": "status",
              "plural": false,
              "selections": (v1/*:: as any*/),
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "concreteType": "EntityFact",
              "kind": "LinkedField",
              "name": "parent",
              "plural": false,
              "selections": [
                {
                  "alias": null,
                  "args": null,
                  "concreteType": null,
                  "kind": "LinkedField",
                  "name": "node",
                  "plural": false,
                  "selections": [
                    (v0/*:: as any*/),
                    (v2/*:: as any*/),
                    {
                      "alias": null,
                      "args": null,
                      "concreteType": "EntityMeta",
                      "kind": "LinkedField",
                      "name": "_meta",
                      "plural": false,
                      "selections": [
                        {
                          "alias": null,
                          "args": null,
                          "concreteType": "EntitySlots",
                          "kind": "LinkedField",
                          "name": "slots",
                          "plural": false,
                          "selections": [
                            {
                              "alias": null,
                              "args": null,
                              "concreteType": "EntityFact",
                              "kind": "LinkedField",
                              "name": "parent",
                              "plural": false,
                              "selections": [
                                {
                                  "alias": null,
                                  "args": null,
                                  "concreteType": null,
                                  "kind": "LinkedField",
                                  "name": "node",
                                  "plural": false,
                                  "selections": [
                                    (v0/*:: as any*/),
                                    (v2/*:: as any*/),
                                    {
                                      "alias": null,
                                      "args": null,
                                      "concreteType": "EntityMeta",
                                      "kind": "LinkedField",
                                      "name": "_meta",
                                      "plural": false,
                                      "selections": [
                                        {
                                          "alias": null,
                                          "args": null,
                                          "concreteType": "EntitySlots",
                                          "kind": "LinkedField",
                                          "name": "slots",
                                          "plural": false,
                                          "selections": [
                                            {
                                              "alias": null,
                                              "args": null,
                                              "concreteType": "EntityFact",
                                              "kind": "LinkedField",
                                              "name": "parent",
                                              "plural": false,
                                              "selections": [
                                                {
                                                  "alias": null,
                                                  "args": null,
                                                  "concreteType": null,
                                                  "kind": "LinkedField",
                                                  "name": "node",
                                                  "plural": false,
                                                  "selections": [
                                                    (v0/*:: as any*/),
                                                    (v2/*:: as any*/)
                                                  ],
                                                  "storageKey": null
                                                }
                                              ],
                                              "storageKey": null
                                            }
                                          ],
                                          "storageKey": null
                                        }
                                      ],
                                      "storageKey": null
                                    }
                                  ],
                                  "storageKey": null
                                }
                              ],
                              "storageKey": null
                            }
                          ],
                          "storageKey": null
                        }
                      ],
                      "storageKey": null
                    }
                  ],
                  "storageKey": null
                }
              ],
              "storageKey": null
            }
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "type": "Node",
  "abstractKey": "__isNode"
};
})();

(node as any).hash = "a651299c578de99a96a5f38a8d7f2313";

export default node;
