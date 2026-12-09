/** Relay store captured from ComponentEntityQuery for ds:global.component.card, count 24. */
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";

const componentEntityRecordsCard = {
  "client:root": {
    __id: "client:root",
    __typename: "__Root",
    'component(uri:"ds:global.component.card")': {
      __ref: "https://ds.canonical.com/global.component.card",
    },
    'subcomponent(uri:"ds:global.component.card")': null,
  },
  "https://ds.canonical.com/global.component.card": {
    __id: "https://ds.canonical.com/global.component.card",
    __typename: "Component",
    name: "Card",
    uri: "https://ds.canonical.com/global.component.card",
    _meta: {
      __ref: "client:https://ds.canonical.com/global.component.card:_meta",
    },
    usage:
      'Cards are intended for use in "collection-based" views. They are suitable for grids and galleries where multiple data objects of the same type are displayed next to each other. \n\n### When to use\n\n- When you have a repeating data structure with a uniform set of attributes that requires high legibility across many instances.\n- When the container itself acts as a toggle or a checkbox for selecting an item from a group. (radio card) // should be linking to forms\n- When the user behavior is focused on exploration of options, rather than searching for an already identified item of the group. Cards facilitate consuming the information of an individual data object, in contrast with a table where the emphasis is on comparison and ability to scan. \n- When building a responsive table, on small viewports, the designer can choose between horizontal scroll, or converting table rows into cards. \n\n### When not to use\n\n- When a single piece of information is being highlighted on a page without any "peers".\n  - Incorrect: A single card floating in the middle of a dashboard to show "Total users".\n  - Remediation: Use a [Tile](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-eThhoLZg3Y) component designed for individual metric display.\n- When the user needs to perform deep data analysis or multi-column sorting on regular size pages.\n  - Incorrect: Forcing 50 columns of data into a small card format.\n  - Remediation: Use a [Table](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-Olq5LYSopF) to allow for better horizontal scanning and sorting of specific values.',
    guidelines: "",
    anatomyDsl:
      '---\n# Authored 2026-09-13 from @canonical/react-ds-global src/lib/component/Card/styles.css on .ds.card\n# The Card is not a surface: it sets no background, so it reads flush on\n# whatever surface it sits on and stays delimited by its border, its radius and\n# the dividers between its sections. It is always a grid participant and a ROW\n# SUBGRID over four fixed section tracks — image, header, content, footer.\nnode:\n  uri: global.component.card\n  styles:\n    layout.type: grid\n    layout.grid.rows: subgrid\n    layout.grid.columns: "minmax(0, 1fr)"\n    # Spans --card-span parent columns (a component-local count, default 1) and\n    # its own four section rows.\n    layout.grid.column: "span 1"\n    layout.grid.row: "span 4"\n    appearance.border.width: dimension.stroke.thickness.medium\n    appearance.border.style: solid\n    appearance.border.color: color.border.muted\n    appearance.radius: dimension.radius.medium\n    # Clips section corners (a full-bleed image) to the card radius.\n    layout.overflow: hidden\n  edges:\n    # Each section sits on its fixed row track and spans the card\'s single\n    # column. An absent section leaves its track empty for this card only.\n    # Image, content and footer draw a divider on their block-end edge when\n    # they are not the last section; the header draws none, so title and\n    # content read as one region.\n    - node:\n        uri: global.subcomponent.card-image\n        styles:\n          layout.grid.row: "1"\n          layout.grid.column: "1 / -1"\n          appearance.border.bottom.color: color.border.muted\n      relation:\n        cardinality: "0..1"\n        slotName: media\n    - node:\n        uri: global.subcomponent.card-header\n        styles:\n          layout.grid.row: "2"\n          layout.grid.column: "1 / -1"\n          # Collapsed to raw 0 when a content section follows, to close the\n          # header/content seam — unthemeable by design.\n          spacing.internal.block.end: 0\n      relation:\n        cardinality: "0..1"\n        slotName: header\n    - node:\n        uri: global.subcomponent.card-content\n        styles:\n          layout.grid.row: "3"\n          layout.grid.column: "1 / -1"\n          appearance.border.bottom.color: color.border.muted\n      relation:\n        cardinality: "1"\n        slotName: default\n    - node:\n        uri: global.subcomponent.card-footer\n        styles:\n          layout.grid.row: "4"\n          layout.grid.column: "1 / -1"\n          appearance.border.bottom.color: color.border.muted\n      relation:\n        cardinality: "0..1"\n        slotName: footer',
    anatomyClassic:
      "https://www.figma.com/design/WGHcOmGMEUF9hMAEoRafL8/%F0%9F%93%95-Pragma---documentation-visuals?node-id=3104-11741&t=ZeOhPBVqjN81UglM-1\n\nhttps://www.figma.com/design/WGHcOmGMEUF9hMAEoRafL8/%F0%9F%93%95-Pragma---documentation-visuals?node-id=2124-397&t=2fO23I8WsyT0YVJ1-4",
    decisionLog: null,
    "subcomponents(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.card:subcomponents(first:24)",
    },
    "specializedBies(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.card:specializedBies(first:24)",
    },
    "inheritsFroms(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.card:inheritsFroms(first:24)",
    },
    "modifierFamilies(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.card:modifierFamilies(first:24)",
    },
    summary:
      "A card is a container that represents one data object in a structure shared by every card in its set. Unlike the more flexible Tile, cards are shown side by side, so their predictable structure lets users compare attributes across objects. Use it for machines, images or plans, where each object has the same fields.",
    version: null,
    "documentationStages(first:1)": {
      __ref:
        "client:https://ds.canonical.com/global.component.card:documentationStages(first:1)",
    },
    tier: {
      __ref: "https://ds.canonical.com/global",
    },
    properties: {
      __refs: [],
    },
    "variants(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.card:variants(first:24)",
    },
    "variantOfs(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.card:variantOfs(first:24)",
    },
  },
  "client:https://ds.canonical.com/global.component.card:_meta": {
    __id: "client:https://ds.canonical.com/global.component.card:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.component.card",
    type: {
      __ref: "https://ds.canonical.com/Component",
    },
  },
  "https://ds.canonical.com/Component": {
    __id: "https://ds.canonical.com/Component",
    __typename: "OntologyClass",
    uri: "https://ds.canonical.com/Component",
    label: "Component",
    namespace: "ds",
  },
  "client:https://ds.canonical.com/global.component.card:subcomponents(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.card:subcomponents(first:24)",
      __typename: "SubcomponentConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:0",
          "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:1",
          "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:2",
          "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:3",
          "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:4",
        ],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:0",
      __typename: "SubcomponentEdge",
      node: {
        __ref: "https://ds.canonical.com/global.subcomponent.card-content",
      },
    },
  "https://ds.canonical.com/global.subcomponent.card-content": {
    __id: "https://ds.canonical.com/global.subcomponent.card-content",
    __typename: "Subcomponent",
    uri: "https://ds.canonical.com/global.subcomponent.card-content",
    name: "Card.Content",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.subcomponent.card-content:_meta",
    },
  },
  "client:https://ds.canonical.com/global.subcomponent.card-content:_meta": {
    __id: "client:https://ds.canonical.com/global.subcomponent.card-content:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.subcomponent.card-content",
  },
  "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:1":
    {
      __id: "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:1",
      __typename: "SubcomponentEdge",
      node: {
        __ref: "https://ds.canonical.com/global.subcomponent.card-footer",
      },
    },
  "https://ds.canonical.com/global.subcomponent.card-footer": {
    __id: "https://ds.canonical.com/global.subcomponent.card-footer",
    __typename: "Subcomponent",
    uri: "https://ds.canonical.com/global.subcomponent.card-footer",
    name: "Card.Footer",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.subcomponent.card-footer:_meta",
    },
  },
  "client:https://ds.canonical.com/global.subcomponent.card-footer:_meta": {
    __id: "client:https://ds.canonical.com/global.subcomponent.card-footer:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.subcomponent.card-footer",
  },
  "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:2":
    {
      __id: "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:2",
      __typename: "SubcomponentEdge",
      node: {
        __ref: "https://ds.canonical.com/global.subcomponent.card-header",
      },
    },
  "https://ds.canonical.com/global.subcomponent.card-header": {
    __id: "https://ds.canonical.com/global.subcomponent.card-header",
    __typename: "Subcomponent",
    uri: "https://ds.canonical.com/global.subcomponent.card-header",
    name: "Card.Header",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.subcomponent.card-header:_meta",
    },
  },
  "client:https://ds.canonical.com/global.subcomponent.card-header:_meta": {
    __id: "client:https://ds.canonical.com/global.subcomponent.card-header:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.subcomponent.card-header",
  },
  "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:3":
    {
      __id: "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:3",
      __typename: "SubcomponentEdge",
      node: {
        __ref: "https://ds.canonical.com/global.subcomponent.card-image",
      },
    },
  "https://ds.canonical.com/global.subcomponent.card-image": {
    __id: "https://ds.canonical.com/global.subcomponent.card-image",
    __typename: "Subcomponent",
    uri: "https://ds.canonical.com/global.subcomponent.card-image",
    name: "Card.Image",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.subcomponent.card-image:_meta",
    },
  },
  "client:https://ds.canonical.com/global.subcomponent.card-image:_meta": {
    __id: "client:https://ds.canonical.com/global.subcomponent.card-image:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.subcomponent.card-image",
  },
  "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:4":
    {
      __id: "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):edges:4",
      __typename: "SubcomponentEdge",
      node: {
        __ref: "https://ds.canonical.com/global.subcomponent.card-thumbnail",
      },
    },
  "https://ds.canonical.com/global.subcomponent.card-thumbnail": {
    __id: "https://ds.canonical.com/global.subcomponent.card-thumbnail",
    __typename: "Subcomponent",
    uri: "https://ds.canonical.com/global.subcomponent.card-thumbnail",
    name: "Card.Thumbnail",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.subcomponent.card-thumbnail:_meta",
    },
  },
  "client:https://ds.canonical.com/global.subcomponent.card-thumbnail:_meta": {
    __id: "client:https://ds.canonical.com/global.subcomponent.card-thumbnail:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.subcomponent.card-thumbnail",
  },
  "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.card:subcomponents(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.card:specializedBies(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.card:specializedBies(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.card:specializedBies(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.card:specializedBies(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.card:specializedBies(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.card:inheritsFroms(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.card:inheritsFroms(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.card:inheritsFroms(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.card:inheritsFroms(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.card:inheritsFroms(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.card:modifierFamilies(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.card:modifierFamilies(first:24)",
      __typename: "ModifierFamilyConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.card:modifierFamilies(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.card:modifierFamilies(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.card:modifierFamilies(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.card:documentationStages(first:1)":
    {
      __id: "client:https://ds.canonical.com/global.component.card:documentationStages(first:1)",
      __typename: "TagConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.component.card:documentationStages(first:1):edges:0",
        ],
      },
    },
  "client:https://ds.canonical.com/global.component.card:documentationStages(first:1):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.component.card:documentationStages(first:1):edges:0",
      __typename: "TagEdge",
      node: {
        __ref: "https://ds.canonical.com/tag.needsfulldocumentation",
      },
    },
  "https://ds.canonical.com/tag.needsfulldocumentation": {
    __id: "https://ds.canonical.com/tag.needsfulldocumentation",
    __typename: "Tag",
    _meta: {
      __ref: "client:https://ds.canonical.com/tag.needsfulldocumentation:_meta",
    },
    uri: "https://ds.canonical.com/tag.needsfulldocumentation",
  },
  "client:https://ds.canonical.com/tag.needsfulldocumentation:_meta": {
    __id: "client:https://ds.canonical.com/tag.needsfulldocumentation:_meta",
    __typename: "EntityMeta",
    title: "needs:full_documentation",
  },
  "https://ds.canonical.com/global": {
    __id: "https://ds.canonical.com/global",
    __typename: "Tier",
    uri: "https://ds.canonical.com/global",
    name: "Global",
    _meta: {
      __ref: "client:https://ds.canonical.com/global:_meta",
    },
  },
  "client:https://ds.canonical.com/global:_meta": {
    __id: "client:https://ds.canonical.com/global:_meta",
    __typename: "EntityMeta",
    curie: "ds:global",
  },
  "client:https://ds.canonical.com/global.component.card:variants(first:24)": {
    __id: "client:https://ds.canonical.com/global.component.card:variants(first:24)",
    __typename: "UIBlockConnection",
    edges: {
      __refs: [],
    },
    pageInfo: {
      __ref:
        "client:https://ds.canonical.com/global.component.card:variants(first:24):pageInfo",
    },
  },
  "client:https://ds.canonical.com/global.component.card:variants(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.card:variants(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.card:variantOfs(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.card:variantOfs(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.card:variantOfs(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.card:variantOfs(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.card:variantOfs(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
} as unknown as RecordMap;

export default componentEntityRecordsCard;
