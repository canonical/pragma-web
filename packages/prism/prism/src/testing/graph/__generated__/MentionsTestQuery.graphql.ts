/**
 * @generated SignedSource<<6cfa64391669d04d2f6356c379cf8a50>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
import type { FragmentRefs } from "relay-runtime";
export type MentionsTestQuery$variables = {
  first: string;
  second: string;
};
export type MentionsTestQuery$data = {
  readonly first: {
    readonly " $fragmentSpreads": FragmentRefs<"PrismProse_mentions">;
  } | null | undefined;
  readonly second: {
    readonly " $fragmentSpreads": FragmentRefs<"PrismProse_mentions">;
  } | null | undefined;
};
export type MentionsTestQuery = {
  response: MentionsTestQuery$data;
  variables: MentionsTestQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "first"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "second"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "id",
    "variableName": "first"
  }
],
v2 = [
  {
    "args": null,
    "kind": "FragmentSpread",
    "name": "PrismProse_mentions"
  }
],
v3 = [
  {
    "kind": "Variable",
    "name": "id",
    "variableName": "second"
  }
],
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
v7 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "__typename",
    "storageKey": null
  },
  {
    "kind": "TypeDiscriminator",
    "abstractKey": "__isNode"
  },
  (v4/*:: as any*/),
  {
    "alias": null,
    "args": null,
    "concreteType": "EntityMeta",
    "kind": "LinkedField",
    "name": "_meta",
    "plural": false,
    "selections": [
      (v5/*:: as any*/),
      {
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
          }
        ],
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "MentionsTestQuery",
    "selections": [
      {
        "alias": "first",
        "args": (v1/*:: as any*/),
        "concreteType": null,
        "kind": "LinkedField",
        "name": "node",
        "plural": false,
        "selections": (v2/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": "second",
        "args": (v3/*:: as any*/),
        "concreteType": null,
        "kind": "LinkedField",
        "name": "node",
        "plural": false,
        "selections": (v2/*:: as any*/),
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
    "name": "MentionsTestQuery",
    "selections": [
      {
        "alias": "first",
        "args": (v1/*:: as any*/),
        "concreteType": null,
        "kind": "LinkedField",
        "name": "node",
        "plural": false,
        "selections": (v7/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": "second",
        "args": (v3/*:: as any*/),
        "concreteType": null,
        "kind": "LinkedField",
        "name": "node",
        "plural": false,
        "selections": (v7/*:: as any*/),
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "9464d1d7e544d213d2bc1032cd812f69",
    "id": null,
    "metadata": {},
    "name": "MentionsTestQuery",
    "operationKind": "query",
    "text": "query MentionsTestQuery(\n  $first: ID!\n  $second: ID!\n) {\n  first: node(id: $first) {\n    __typename\n    ...PrismProse_mentions\n    uri\n  }\n  second: node(id: $second) {\n    __typename\n    ...PrismProse_mentions\n    uri\n  }\n}\n\nfragment PrismChip_node on Node {\n  __isNode: __typename\n  uri\n  ...PrismClasses_node\n  _meta {\n    slots {\n      label\n    }\n  }\n}\n\nfragment PrismClasses_node on Node {\n  __isNode: __typename\n  uri\n  _meta {\n    type {\n      uri\n      _meta {\n        curie\n      }\n      superclasses {\n        uri\n        _meta {\n          curie\n        }\n        superclasses {\n          uri\n        }\n      }\n    }\n  }\n}\n\nfragment PrismProse_mentions on Node {\n  __isNode: __typename\n  uri\n  _meta {\n    curie\n  }\n  ...PrismChip_node\n}\n"
  }
};
})();

(node as any).hash = "4f313a0685e01197f48bc487fa3bd01b";

export default node;
