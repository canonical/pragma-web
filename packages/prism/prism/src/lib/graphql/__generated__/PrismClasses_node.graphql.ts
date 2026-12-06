/**
 * @generated SignedSource<<3914ced8c512ff23a9a987f8a80d82ff>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ReaderFragment } from 'relay-runtime';
import type { FragmentRefs } from "relay-runtime";
export type PrismClasses_node$data = {
  readonly _meta: {
    readonly type: {
      readonly _meta: {
        readonly curie: string;
      };
      readonly superclasses: ReadonlyArray<{
        readonly _meta: {
          readonly curie: string;
        };
        readonly uri: string;
      }>;
      readonly uri: string;
    };
  };
  readonly uri: string;
  readonly " $fragmentType": "PrismClasses_node";
};
export type PrismClasses_node$key = {
  readonly " $data"?: PrismClasses_node$data;
  readonly " $fragmentSpreads": FragmentRefs<"PrismClasses_node">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "uri",
  "storageKey": null
},
v1 = {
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
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "PrismClasses_node",
  "selections": [
    (v0/*:: as any*/),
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
          "concreteType": "OntologyClass",
          "kind": "LinkedField",
          "name": "type",
          "plural": false,
          "selections": [
            (v0/*:: as any*/),
            (v1/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "concreteType": "OntologyClass",
              "kind": "LinkedField",
              "name": "superclasses",
              "plural": true,
              "selections": [
                (v0/*:: as any*/),
                (v1/*:: as any*/)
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

(node as any).hash = "7e7b3a30b36580f637ebd4be27315f5b";

export default node;
