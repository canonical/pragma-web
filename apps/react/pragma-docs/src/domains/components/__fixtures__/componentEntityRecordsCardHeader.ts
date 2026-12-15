/** Relay store captured from ComponentEntityQuery for ds:global.subcomponent.card-header, count 24. */
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";

const componentEntityRecordsCardHeader = {
  "client:root": {
    __id: "client:root",
    __typename: "__Root",
    'component(uri:"ds:global.subcomponent.card-header")': null,
    'subcomponent(uri:"ds:global.subcomponent.card-header")': {
      __ref: "https://ds.canonical.com/global.subcomponent.card-header",
    },
  },
  "https://ds.canonical.com/global.subcomponent.card-header": {
    __id: "https://ds.canonical.com/global.subcomponent.card-header",
    __typename: "Subcomponent",
    name: "Card.Header",
    uri: "https://ds.canonical.com/global.subcomponent.card-header",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.subcomponent.card-header:_meta",
    },
    summary:
      "The card header is a structural sub-component used to provide the primary context for the [Card](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-Gm_-gu8fGD). It contains the title and optional subtitles or icons to identify the object being described. Its sole functionality is to offer a consistent anchoring point for identification at the top of the container.",
    "parentComponents(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.subcomponent.card-header:parentComponents(first:24)",
    },
  },
  "client:https://ds.canonical.com/global.subcomponent.card-header:_meta": {
    __id: "client:https://ds.canonical.com/global.subcomponent.card-header:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.subcomponent.card-header",
  },
  "client:https://ds.canonical.com/global.subcomponent.card-header:parentComponents(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.subcomponent.card-header:parentComponents(first:24)",
      __typename: "ComponentConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.subcomponent.card-header:parentComponents(first:24):edges:0",
        ],
      },
    },
  "client:https://ds.canonical.com/global.subcomponent.card-header:parentComponents(first:24):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.subcomponent.card-header:parentComponents(first:24):edges:0",
      __typename: "ComponentEdge",
      node: {
        __ref: "https://ds.canonical.com/global.component.card",
      },
    },
  "https://ds.canonical.com/global.component.card": {
    __id: "https://ds.canonical.com/global.component.card",
    __typename: "Component",
    uri: "https://ds.canonical.com/global.component.card",
    name: "Card",
    _meta: {
      __ref: "client:https://ds.canonical.com/global.component.card:_meta",
    },
  },
  "client:https://ds.canonical.com/global.component.card:_meta": {
    __id: "client:https://ds.canonical.com/global.component.card:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.component.card",
  },
} as unknown as RecordMap;

export default componentEntityRecordsCardHeader;
