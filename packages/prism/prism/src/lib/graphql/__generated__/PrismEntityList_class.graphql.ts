/**
 * @generated SignedSource<<dec2f5dfbb125aa2c08f88dbe2aa5354>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ReaderFragment } from 'relay-runtime';
import type { FragmentRefs } from "relay-runtime";
export type PrismEntityList_class$data = {
  readonly instances: {
    readonly edges: ReadonlyArray<{
      readonly node: {
        readonly _meta: {
          readonly curie: string;
          readonly slots: {
            readonly category: string;
            readonly label: string;
            readonly status: {
              readonly value: string;
            } | null | undefined;
          };
        };
        readonly uri: string;
        readonly " $fragmentSpreads": FragmentRefs<"PrismCard_node" | "PrismChip_node">;
      };
    }>;
  };
  readonly uri: string;
  readonly " $fragmentType": "PrismEntityList_class";
};
export type PrismEntityList_class$key = {
  readonly " $data"?: PrismEntityList_class$data;
  readonly " $fragmentSpreads": FragmentRefs<"PrismEntityList_class">;
};

import PrismEntityListPaginationQuery_graphql from './PrismEntityListPaginationQuery.graphql';

const node: ReaderFragment = (function(){
var v0 = [
  "instances"
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "uri",
  "storageKey": null
};
return {
  "argumentDefinitions": [
    {
      "defaultValue": 100,
      "kind": "LocalArgument",
      "name": "count"
    },
    {
      "defaultValue": null,
      "kind": "LocalArgument",
      "name": "cursor"
    }
  ],
  "kind": "Fragment",
  "metadata": {
    "connection": [
      {
        "count": "count",
        "cursor": "cursor",
        "direction": "forward",
        "path": (v0/*:: as any*/)
      }
    ],
    "refetch": {
      "connection": {
        "forward": {
          "count": "count",
          "cursor": "cursor"
        },
        "backward": null,
        "path": (v0/*:: as any*/)
      },
      "fragmentPathInResult": [
        "node"
      ],
      "operation": PrismEntityListPaginationQuery_graphql,
      "identifierInfo": {
        "identifierField": "uri",
        "identifierQueryVariableName": "id"
      }
    }
  },
  "name": "PrismEntityList_class",
  "selections": [
    {
      "alias": "instances",
      "args": null,
      "concreteType": "NodeConnection",
      "kind": "LinkedField",
      "name": "__PrismEntityList_instances_connection",
      "plural": false,
      "selections": [
        {
          "alias": null,
          "args": null,
          "concreteType": "NodeEdge",
          "kind": "LinkedField",
          "name": "edges",
          "plural": true,
          "selections": [
            {
              "alias": null,
              "args": null,
              "concreteType": null,
              "kind": "LinkedField",
              "name": "node",
              "plural": false,
              "selections": [
                (v1/*:: as any*/),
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
                          "concreteType": "EntityFact",
                          "kind": "LinkedField",
                          "name": "status",
                          "plural": false,
                          "selections": [
                            {
                              "alias": null,
                              "args": null,
                              "kind": "ScalarField",
                              "name": "value",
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
                },
                {
                  "args": null,
                  "kind": "FragmentSpread",
                  "name": "PrismCard_node"
                },
                {
                  "args": null,
                  "kind": "FragmentSpread",
                  "name": "PrismChip_node"
                },
                {
                  "alias": null,
                  "args": null,
                  "kind": "ScalarField",
                  "name": "__typename",
                  "storageKey": null
                }
              ],
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "cursor",
              "storageKey": null
            }
          ],
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "PageInfo",
          "kind": "LinkedField",
          "name": "pageInfo",
          "plural": false,
          "selections": [
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "endCursor",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "hasNextPage",
              "storageKey": null
            }
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    (v1/*:: as any*/)
  ],
  "type": "OntologyClass",
  "abstractKey": null
};
})();

(node as any).hash = "e9347590fd9ebcc904578cf028be2662";

export default node;
