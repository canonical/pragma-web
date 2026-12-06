/**
 * @generated SignedSource<<0a05cc508b4759306d0ef1276f9f1e13>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ReaderFragment } from 'relay-runtime';
import type { FragmentRefs } from "relay-runtime";
export type PrismChip_node$data = {
  readonly _meta: {
    readonly curie: string;
    readonly slots: {
      readonly label: string;
    };
  };
  readonly uri: string;
  readonly " $fragmentSpreads": FragmentRefs<"PrismClasses_node">;
  readonly " $fragmentType": "PrismChip_node";
};
export type PrismChip_node$key = {
  readonly " $data"?: PrismChip_node$data;
  readonly " $fragmentSpreads": FragmentRefs<"PrismChip_node">;
};

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "PrismChip_node",
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "uri",
      "storageKey": null
    },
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

(node as any).hash = "ded439099d856625d612ec293c761e28";

export default node;
