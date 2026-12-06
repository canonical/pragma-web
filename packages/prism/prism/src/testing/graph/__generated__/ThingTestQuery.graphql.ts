/**
 * @generated SignedSource<<2902bbc8b3c4d25c95416e4ac4011c91>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
import type { FragmentRefs } from "relay-runtime";
export type ThingTestQuery$variables = {
  id: string;
};
export type ThingTestQuery$data = {
  readonly node: {
    readonly " $fragmentSpreads": FragmentRefs<"PrismCard_node" | "PrismChip_node" | "PrismPageHeader_node" | "PrismRow_node">;
  } | null | undefined;
};
export type ThingTestQuery = {
  response: ThingTestQuery$data;
  variables: ThingTestQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "id",
    "variableName": "id"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "__typename",
  "storageKey": null
},
v3 = {
  "kind": "TypeDiscriminator",
  "abstractKey": "__isNode"
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "uri",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "curie",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "concreteType": "EntityMeta",
  "kind": "LinkedField",
  "name": "_meta",
  "plural": false,
  "selections": [
    (v5/*:: as any*/)
  ],
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "concreteType": "OntologyClass",
  "kind": "LinkedField",
  "name": "type",
  "plural": false,
  "selections": [
    (v4/*:: as any*/),
    (v6/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "concreteType": "OntologyClass",
      "kind": "LinkedField",
      "name": "superclasses",
      "plural": true,
      "selections": [
        (v4/*:: as any*/),
        (v6/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "concreteType": "OntologyClass",
          "kind": "LinkedField",
          "name": "superclasses",
          "plural": true,
          "selections": [
            (v4/*:: as any*/)
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "label",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "value",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "concreteType": "EntitySlots",
  "kind": "LinkedField",
  "name": "slots",
  "plural": false,
  "selections": [
    (v8/*:: as any*/)
  ],
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "concreteType": "EntityMeta",
  "kind": "LinkedField",
  "name": "_meta",
  "plural": false,
  "selections": [
    (v7/*:: as any*/),
    (v5/*:: as any*/),
    (v10/*:: as any*/)
  ],
  "storageKey": null
},
v13 = [
  (v11/*:: as any*/),
  (v9/*:: as any*/),
  {
    "alias": null,
    "args": null,
    "concreteType": null,
    "kind": "LinkedField",
    "name": "node",
    "plural": false,
    "selections": [
      (v2/*:: as any*/),
      (v3/*:: as any*/),
      (v4/*:: as any*/),
      (v12/*:: as any*/)
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "ThingTestQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": null,
        "kind": "LinkedField",
        "name": "node",
        "plural": false,
        "selections": [
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "PrismChip_node"
          },
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "PrismRow_node"
          },
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "PrismCard_node"
          },
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "PrismPageHeader_node"
          }
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "ThingTestQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": null,
        "kind": "LinkedField",
        "name": "node",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "EntityMeta",
            "kind": "LinkedField",
            "name": "_meta",
            "plural": false,
            "selections": [
              (v7/*:: as any*/),
              (v5/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "EntitySlots",
                "kind": "LinkedField",
                "name": "slots",
                "plural": false,
                "selections": [
                  (v8/*:: as any*/),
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
                      (v9/*:: as any*/),
                      {
                        "alias": null,
                        "args": null,
                        "concreteType": null,
                        "kind": "LinkedField",
                        "name": "node",
                        "plural": false,
                        "selections": [
                          (v2/*:: as any*/),
                          {
                            "alias": null,
                            "args": null,
                            "concreteType": "EntityMeta",
                            "kind": "LinkedField",
                            "name": "_meta",
                            "plural": false,
                            "selections": [
                              (v5/*:: as any*/),
                              (v10/*:: as any*/),
                              (v7/*:: as any*/)
                            ],
                            "storageKey": null
                          },
                          (v4/*:: as any*/),
                          (v3/*:: as any*/)
                        ],
                        "storageKey": null
                      },
                      (v11/*:: as any*/)
                    ],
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
                    "selections": (v13/*:: as any*/),
                    "storageKey": null
                  },
                  {
                    "alias": null,
                    "args": null,
                    "concreteType": "EntityFact",
                    "kind": "LinkedField",
                    "name": "version",
                    "plural": false,
                    "selections": (v13/*:: as any*/),
                    "storageKey": null
                  },
                  {
                    "alias": null,
                    "args": null,
                    "concreteType": "EntityFact",
                    "kind": "LinkedField",
                    "name": "facts",
                    "plural": true,
                    "selections": (v13/*:: as any*/),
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
                          (v2/*:: as any*/),
                          (v4/*:: as any*/),
                          (v3/*:: as any*/),
                          {
                            "alias": null,
                            "args": null,
                            "concreteType": "EntityMeta",
                            "kind": "LinkedField",
                            "name": "_meta",
                            "plural": false,
                            "selections": [
                              (v7/*:: as any*/),
                              (v5/*:: as any*/),
                              {
                                "alias": null,
                                "args": null,
                                "concreteType": "EntitySlots",
                                "kind": "LinkedField",
                                "name": "slots",
                                "plural": false,
                                "selections": [
                                  (v8/*:: as any*/),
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
                                          (v2/*:: as any*/),
                                          (v4/*:: as any*/),
                                          (v3/*:: as any*/),
                                          {
                                            "alias": null,
                                            "args": null,
                                            "concreteType": "EntityMeta",
                                            "kind": "LinkedField",
                                            "name": "_meta",
                                            "plural": false,
                                            "selections": [
                                              (v7/*:: as any*/),
                                              (v5/*:: as any*/),
                                              {
                                                "alias": null,
                                                "args": null,
                                                "concreteType": "EntitySlots",
                                                "kind": "LinkedField",
                                                "name": "slots",
                                                "plural": false,
                                                "selections": [
                                                  (v8/*:: as any*/),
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
                                                          (v2/*:: as any*/),
                                                          (v4/*:: as any*/),
                                                          (v3/*:: as any*/),
                                                          (v12/*:: as any*/)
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
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "3d743c36c18743f3b5d0c75d775382c0",
    "id": null,
    "metadata": {},
    "name": "ThingTestQuery",
    "operationKind": "query",
    "text": "query ThingTestQuery(\n  $id: ID!\n) {\n  node(id: $id) {\n    __typename\n    ...PrismChip_node\n    ...PrismRow_node\n    ...PrismCard_node\n    ...PrismPageHeader_node\n    uri\n  }\n}\n\nfragment PrismCard_node on Node {\n  __isNode: __typename\n  uri\n  ...PrismClasses_node\n  _meta {\n    curie\n    slots {\n      label\n      category\n      description\n      location {\n        ...PrismFact_fact\n      }\n      version {\n        ...PrismFact_fact\n      }\n      status {\n        ...PrismFact_fact\n      }\n      facts {\n        name\n        ...PrismFact_fact\n      }\n    }\n  }\n}\n\nfragment PrismChip_node on Node {\n  __isNode: __typename\n  uri\n  ...PrismClasses_node\n  _meta {\n    curie\n    slots {\n      label\n    }\n  }\n}\n\nfragment PrismClasses_node on Node {\n  __isNode: __typename\n  uri\n  _meta {\n    type {\n      uri\n      _meta {\n        curie\n      }\n      superclasses {\n        uri\n        _meta {\n          curie\n        }\n        superclasses {\n          uri\n        }\n      }\n    }\n  }\n}\n\nfragment PrismFact_fact on EntityFact {\n  name\n  value\n  node {\n    __typename\n    ...PrismChip_node\n    uri\n  }\n}\n\nfragment PrismPageHeader_node on Node {\n  __isNode: __typename\n  uri\n  ...PrismClasses_node\n  _meta {\n    curie\n    slots {\n      label\n      category\n      description\n      location {\n        ...PrismFact_fact\n      }\n      version {\n        ...PrismFact_fact\n      }\n      status {\n        ...PrismFact_fact\n      }\n      parent {\n        node {\n          __typename\n          uri\n          ...PrismChip_node\n          _meta {\n            slots {\n              parent {\n                node {\n                  __typename\n                  uri\n                  ...PrismChip_node\n                  _meta {\n                    slots {\n                      parent {\n                        node {\n                          __typename\n                          uri\n                          ...PrismChip_node\n                        }\n                      }\n                    }\n                  }\n                }\n              }\n            }\n          }\n        }\n      }\n    }\n  }\n}\n\nfragment PrismRow_node on Node {\n  __isNode: __typename\n  uri\n  ...PrismClasses_node\n  _meta {\n    curie\n    slots {\n      label\n      category\n      status {\n        value\n        node {\n          __typename\n          _meta {\n            curie\n            slots {\n              label\n            }\n          }\n          uri\n        }\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "0ffc46eab2e47d9053dd9df683f12142";

export default node;
