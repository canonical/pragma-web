/**
 * @generated SignedSource<<b1ca385019b626e410db3697f8f783da>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ReaderFragment } from 'relay-runtime';
import type { FragmentRefs } from "relay-runtime";
export type PrismProse_mentions$data = ReadonlyArray<{
  readonly _meta: {
    readonly curie: string;
  };
  readonly uri: string;
  readonly " $fragmentSpreads": FragmentRefs<"PrismChip_node">;
  readonly " $fragmentType": "PrismProse_mentions";
}>;
export type PrismProse_mentions$key = ReadonlyArray<{
  readonly " $data"?: PrismProse_mentions$data;
  readonly " $fragmentSpreads": FragmentRefs<"PrismProse_mentions">;
}>;

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": {
    "plural": true
  },
  "name": "PrismProse_mentions",
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "uri",
      "storageKey": null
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
        }
      ],
      "storageKey": null
    },
    {
      "args": null,
      "kind": "FragmentSpread",
      "name": "PrismChip_node"
    }
  ],
  "type": "Node",
  "abstractKey": "__isNode"
};

(node as any).hash = "d2795a109a097e484f11c0591d41c386";

export default node;
