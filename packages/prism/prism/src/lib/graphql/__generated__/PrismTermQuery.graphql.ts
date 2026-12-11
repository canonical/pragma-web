/**
 * @generated SignedSource<<08864fcf8d6b4d5f42454fbd1a2d45b7>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type PropertyKind = "ANNOTATION" | "DATATYPE" | "OBJECT" | "%future added value";
export type PrismTermQuery$variables = {
  term: string;
};
export type PrismTermQuery$data = {
  readonly ontologyClass: {
    readonly _meta: {
      readonly comment: string | null | undefined;
      readonly curie: string;
      readonly definition: string | null | undefined;
      readonly title: string;
    };
    readonly instanceCount: number;
    readonly isAbstract: boolean;
    readonly properties: ReadonlyArray<{
      readonly inherited: boolean;
      readonly name: string;
      readonly property: {
        readonly kind: PropertyKind;
        readonly label: string | null | undefined;
        readonly range: string;
        readonly uri: string;
      };
      readonly required: boolean;
      readonly singular: boolean;
    }>;
    readonly subclasses: ReadonlyArray<{
      readonly _meta: {
        readonly curie: string;
        readonly title: string;
      };
      readonly uri: string;
    }>;
    readonly superclass: {
      readonly _meta: {
        readonly curie: string;
        readonly title: string;
      };
      readonly uri: string;
    } | null | undefined;
    readonly uri: string;
  } | null | undefined;
  readonly ontologyProperty: {
    readonly definition: string | null | undefined;
    readonly domain: {
      readonly _meta: {
        readonly curie: string;
        readonly title: string;
      };
      readonly uri: string;
    } | null | undefined;
    readonly functional: boolean;
    readonly inverse: {
      readonly label: string | null | undefined;
      readonly uri: string;
    } | null | undefined;
    readonly kind: PropertyKind;
    readonly label: string | null | undefined;
    readonly range: string;
    readonly uri: string;
  } | null | undefined;
};
export type PrismTermQuery = {
  response: PrismTermQuery$data;
  variables: PrismTermQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "term"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "uri",
    "variableName": "term"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "uri",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "curie",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "definition",
  "storageKey": null
},
v6 = [
  (v2/*:: as any*/),
  {
    "alias": null,
    "args": null,
    "concreteType": "EntityMeta",
    "kind": "LinkedField",
    "name": "_meta",
    "plural": false,
    "selections": [
      (v3/*:: as any*/),
      (v4/*:: as any*/)
    ],
    "storageKey": null
  }
],
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "label",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "kind",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "range",
  "storageKey": null
},
v10 = [
  {
    "alias": null,
    "args": (v1/*:: as any*/),
    "concreteType": "OntologyClass",
    "kind": "LinkedField",
    "name": "ontologyClass",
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
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "comment",
            "storageKey": null
          },
          (v5/*:: as any*/)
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
        "kind": "ScalarField",
        "name": "instanceCount",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "OntologyClass",
        "kind": "LinkedField",
        "name": "superclass",
        "plural": false,
        "selections": (v6/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "OntologyClass",
        "kind": "LinkedField",
        "name": "subclasses",
        "plural": true,
        "selections": (v6/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "ClassProperty",
        "kind": "LinkedField",
        "name": "properties",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "name",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "required",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "singular",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "inherited",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "OntologyProperty",
            "kind": "LinkedField",
            "name": "property",
            "plural": false,
            "selections": [
              (v2/*:: as any*/),
              (v7/*:: as any*/),
              (v8/*:: as any*/),
              (v9/*:: as any*/)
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
    "args": (v1/*:: as any*/),
    "concreteType": "OntologyProperty",
    "kind": "LinkedField",
    "name": "ontologyProperty",
    "plural": false,
    "selections": [
      (v2/*:: as any*/),
      (v7/*:: as any*/),
      (v5/*:: as any*/),
      (v8/*:: as any*/),
      (v9/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "functional",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "OntologyClass",
        "kind": "LinkedField",
        "name": "domain",
        "plural": false,
        "selections": (v6/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "OntologyProperty",
        "kind": "LinkedField",
        "name": "inverse",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v7/*:: as any*/)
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
    "name": "PrismTermQuery",
    "selections": (v10/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PrismTermQuery",
    "selections": (v10/*:: as any*/)
  },
  "params": {
    "cacheID": "db6124bd5042d8032cc0f4d0a4f3ff5a",
    "id": null,
    "metadata": {},
    "name": "PrismTermQuery",
    "operationKind": "query",
    "text": "query PrismTermQuery(\n  $term: String!\n) {\n  ontologyClass(uri: $term) {\n    uri\n    _meta {\n      curie\n      title\n      comment\n      definition\n    }\n    isAbstract\n    instanceCount\n    superclass {\n      uri\n      _meta {\n        curie\n        title\n      }\n    }\n    subclasses {\n      uri\n      _meta {\n        curie\n        title\n      }\n    }\n    properties {\n      name\n      required\n      singular\n      inherited\n      property {\n        uri\n        label\n        kind\n        range\n      }\n    }\n  }\n  ontologyProperty(uri: $term) {\n    uri\n    label\n    definition\n    kind\n    range\n    functional\n    domain {\n      uri\n      _meta {\n        curie\n        title\n      }\n    }\n    inverse {\n      uri\n      label\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "642c00b2e768692788b3c85deabd7980";

export default node;
