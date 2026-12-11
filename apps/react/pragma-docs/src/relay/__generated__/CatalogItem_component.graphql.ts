/**
 * @generated SignedSource<<5af2780819f1d4de010dd72f9b3c6725>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type CatalogItem_component$data = {
  readonly _meta: {
    readonly curie: string;
  };
  readonly name: string | null | undefined;
  readonly uri: string;
  readonly " $fragmentType": "CatalogItem_component";
};
export type CatalogItem_component$key = {
  readonly " $data"?: CatalogItem_component$data;
  readonly " $fragmentSpreads": FragmentRefs<"CatalogItem_component">;
};

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "CatalogItem_component",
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
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "name",
      "storageKey": null
    }
  ],
  "type": "Component",
  "abstractKey": null
};

(node as any).hash = "990f41b755120859bbadaacd7c185537";

export default node;
