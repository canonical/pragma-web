/**
 * @generated SignedSource<<e2e0a46ecf3342264f8c977f46bf0df3>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ReaderFragment } from 'relay-runtime';
import type { FragmentRefs } from "relay-runtime";
export type PrismChip_node$data = {
  readonly _meta: {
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

(node as any).hash = "e24e85d04f8c503fcf8bd77f2b98301e";

export default node;
