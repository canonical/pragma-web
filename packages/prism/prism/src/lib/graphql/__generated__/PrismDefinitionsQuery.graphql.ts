/**
 * @generated SignedSource<<2aac214b6d43768fcc260320c3a93c88>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type PropertyKind = "ANNOTATION" | "DATATYPE" | "OBJECT" | "%future added value";
export type PrismDefinitionsQuery$variables = Record<PropertyKey, never>;
export type PrismDefinitionsQuery$data = {
  readonly ontologies: ReadonlyArray<{
    readonly classes: ReadonlyArray<{
      readonly _meta: {
        readonly curie: string;
        readonly title: string;
      };
      readonly isAbstract: boolean;
      readonly superclass: {
        readonly uri: string;
      } | null | undefined;
      readonly uri: string;
    }>;
    readonly label: string | null | undefined;
    readonly namespace: string;
    readonly prefix: string;
    readonly properties: ReadonlyArray<{
      readonly domain: {
        readonly uri: string;
      } | null | undefined;
      readonly kind: PropertyKind;
      readonly label: string | null | undefined;
      readonly range: string;
      readonly uri: string;
    }>;
  }>;
};
export type PrismDefinitionsQuery = {
  response: PrismDefinitionsQuery$data;
  variables: PrismDefinitionsQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "label",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "uri",
  "storageKey": null
},
v2 = [
  (v1/*:: as any*/)
],
v3 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "Ontology",
    "kind": "LinkedField",
    "name": "ontologies",
    "plural": true,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "prefix",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "namespace",
        "storageKey": null
      },
      (v0/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "OntologyClass",
        "kind": "LinkedField",
        "name": "classes",
        "plural": true,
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
                "kind": "ScalarField",
                "name": "title",
                "storageKey": null
              }
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "isAbstract",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "OntologyClass",
            "kind": "LinkedField",
            "name": "superclass",
            "plural": false,
            "selections": (v2/*:: as any*/),
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "OntologyProperty",
        "kind": "LinkedField",
        "name": "properties",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
          (v0/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "kind",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "range",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "OntologyClass",
            "kind": "LinkedField",
            "name": "domain",
            "plural": false,
            "selections": (v2/*:: as any*/),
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
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "PrismDefinitionsQuery",
    "selections": (v3/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "PrismDefinitionsQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "2c92b4c152f94ef905f4b176c2d00244",
    "id": null,
    "metadata": {},
    "name": "PrismDefinitionsQuery",
    "operationKind": "query",
    "text": "query PrismDefinitionsQuery {\n  ontologies {\n    prefix\n    namespace\n    label\n    classes {\n      uri\n      _meta {\n        curie\n        title\n      }\n      isAbstract\n      superclass {\n        uri\n      }\n    }\n    properties {\n      uri\n      label\n      kind\n      range\n      domain {\n        uri\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "9a245e70851a055ccd521221a5f89fe8";

export default node;
