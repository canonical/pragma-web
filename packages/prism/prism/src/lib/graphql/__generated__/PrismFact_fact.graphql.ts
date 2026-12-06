/**
 * @generated SignedSource<<8ed6a70fd0e71b977c218d4c46346028>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ReaderFragment } from 'relay-runtime';
import type { FragmentRefs } from "relay-runtime";
export type PrismFact_fact$data = {
  readonly name: string;
  readonly node: {
    readonly " $fragmentSpreads": FragmentRefs<"PrismChip_node">;
  } | null | undefined;
  readonly value: string;
  readonly " $fragmentType": "PrismFact_fact";
};
export type PrismFact_fact$key = {
  readonly " $data"?: PrismFact_fact$data;
  readonly " $fragmentSpreads": FragmentRefs<"PrismFact_fact">;
};

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "PrismFact_fact",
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
      "name": "value",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": null,
      "kind": "LinkedField",
      "name": "node",
      "plural": false,
      "selections": [
        {
          "args": null,
          "kind": "FragmentSpread",
          "name": "PrismChip_node"
        }
      ],
      "storageKey": null
    }
  ],
  "type": "EntityFact",
  "abstractKey": null
};

(node as any).hash = "e7e4b763a75b73f737cc1afb8ea61e08";

export default node;
