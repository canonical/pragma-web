/**
 * @generated SignedSource<<f0f5a990b44087f4b16c7cac6c5e1023>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type CatalogList_query$data = {
  readonly components: {
    readonly edges: ReadonlyArray<{
      readonly node: {
        readonly _meta: {
          readonly curie: string;
        };
        readonly inheritsFroms: {
          readonly edges: ReadonlyArray<{
            readonly node: {
              readonly uri: string;
            };
          }>;
        };
        readonly specializedBies: {
          readonly edges: ReadonlyArray<{
            readonly node: {
              readonly _meta: {
                readonly curie: string;
              };
              readonly name: string | null | undefined;
            };
          }>;
        };
        readonly subcomponents: {
          readonly edges: ReadonlyArray<{
            readonly node: {
              readonly _meta: {
                readonly curie: string;
              };
              readonly name: string | null | undefined;
              readonly uri: string;
            };
          }>;
        };
        readonly tier: {
          readonly name: string | null | undefined;
        } | null | undefined;
        readonly uri: string;
        readonly " $fragmentSpreads": FragmentRefs<"CatalogItem_component">;
      };
    }>;
    readonly pageInfo: {
      readonly endCursor: string | null | undefined;
      readonly hasNextPage: boolean;
    };
  };
  readonly " $fragmentType": "CatalogList_query";
};
export type CatalogList_query$key = {
  readonly " $data"?: CatalogList_query$data;
  readonly " $fragmentSpreads": FragmentRefs<"CatalogList_query">;
};

import CatalogListPaginationQuery_graphql from './CatalogListPaginationQuery.graphql';

const node: ReaderFragment = (function(){
var v0 = [
  "components"
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "uri",
  "storageKey": null
},
v2 = {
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
    }
  ],
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v4 = [
  {
    "kind": "Literal",
    "name": "first",
    "value": 100
  }
];
return {
  "argumentDefinitions": [
    {
      "defaultValue": null,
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
      "fragmentPathInResult": [],
      "operation": CatalogListPaginationQuery_graphql
    }
  },
  "name": "CatalogList_query",
  "selections": [
    {
      "alias": "components",
      "args": null,
      "concreteType": "ComponentConnection",
      "kind": "LinkedField",
      "name": "__CatalogList_components_connection",
      "plural": false,
      "selections": [
        {
          "alias": null,
          "args": null,
          "concreteType": "ComponentEdge",
          "kind": "LinkedField",
          "name": "edges",
          "plural": true,
          "selections": [
            {
              "alias": null,
              "args": null,
              "concreteType": "Component",
              "kind": "LinkedField",
              "name": "node",
              "plural": false,
              "selections": [
                (v1/*:: as any*/),
                (v2/*:: as any*/),
                {
                  "alias": null,
                  "args": null,
                  "concreteType": "Tier",
                  "kind": "LinkedField",
                  "name": "tier",
                  "plural": false,
                  "selections": [
                    (v3/*:: as any*/)
                  ],
                  "storageKey": null
                },
                {
                  "alias": null,
                  "args": (v4/*:: as any*/),
                  "concreteType": "SubcomponentConnection",
                  "kind": "LinkedField",
                  "name": "subcomponents",
                  "plural": false,
                  "selections": [
                    {
                      "alias": null,
                      "args": null,
                      "concreteType": "SubcomponentEdge",
                      "kind": "LinkedField",
                      "name": "edges",
                      "plural": true,
                      "selections": [
                        {
                          "alias": null,
                          "args": null,
                          "concreteType": "Subcomponent",
                          "kind": "LinkedField",
                          "name": "node",
                          "plural": false,
                          "selections": [
                            (v1/*:: as any*/),
                            (v3/*:: as any*/),
                            (v2/*:: as any*/)
                          ],
                          "storageKey": null
                        }
                      ],
                      "storageKey": null
                    }
                  ],
                  "storageKey": "subcomponents(first:100)"
                },
                {
                  "alias": null,
                  "args": (v4/*:: as any*/),
                  "concreteType": "UIBlockConnection",
                  "kind": "LinkedField",
                  "name": "specializedBies",
                  "plural": false,
                  "selections": [
                    {
                      "alias": null,
                      "args": null,
                      "concreteType": "UIBlockEdge",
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
                            (v3/*:: as any*/),
                            (v2/*:: as any*/)
                          ],
                          "storageKey": null
                        }
                      ],
                      "storageKey": null
                    }
                  ],
                  "storageKey": "specializedBies(first:100)"
                },
                {
                  "alias": null,
                  "args": [
                    {
                      "kind": "Literal",
                      "name": "first",
                      "value": 1
                    }
                  ],
                  "concreteType": "UIBlockConnection",
                  "kind": "LinkedField",
                  "name": "inheritsFroms",
                  "plural": false,
                  "selections": [
                    {
                      "alias": null,
                      "args": null,
                      "concreteType": "UIBlockEdge",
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
                            (v1/*:: as any*/)
                          ],
                          "storageKey": null
                        }
                      ],
                      "storageKey": null
                    }
                  ],
                  "storageKey": "inheritsFroms(first:1)"
                },
                {
                  "args": null,
                  "kind": "FragmentSpread",
                  "name": "CatalogItem_component"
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
    }
  ],
  "type": "Query",
  "abstractKey": null
};
})();

(node as any).hash = "0f6f943f80ceeeb25f90e012ea75aa91";

export default node;
