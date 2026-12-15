/** Relay store captured from ComponentEntityQuery for ds:global.component.icon_button, count 24. */
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";

const componentEntityRecordsIconButton = {
  "client:root": {
    __id: "client:root",
    __typename: "__Root",
    'component(uri:"ds:global.component.icon_button")': {
      __ref: "https://ds.canonical.com/global.component.icon_button",
    },
    'subcomponent(uri:"ds:global.component.icon_button")': null,
  },
  "https://ds.canonical.com/global.component.icon_button": {
    __id: "https://ds.canonical.com/global.component.icon_button",
    __typename: "Component",
    name: "IconButton",
    uri: "https://ds.canonical.com/global.component.icon_button",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.component.icon_button:_meta",
    },
    usage:
      "A button with only an icon, used for actions represented by widely recognised icons. It retains the hierarchy, states and density of [Button](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-8SdtbQUhTr).\n\n## When to use\n\n- Common actions with a recognizable icon (edit, delete, copy, close) where space is short\n- Triggers of a menu or panel whose icon names the action (a gear, three vertical dots)\n- Rows of actions in toolbars and tables\n\n## When not to use\n\n- The icon alone is unclear: use a Button with a label\n- A menu needs a visible cue: use a DropdownButton\n- Navigation: use a link\n- The main action of a page: use a Button with a label",
    guidelines:
      "### Tooltip\n\n- Always pair it with a Tooltip that states the action, composed around the button; the button stays the root.\n- Keep the Tooltip closed while a panel the button opened is open.\n\n### Content\n\n- One icon, no text. The Tooltip is a short verb and noun in sentence case.\n\n### Size and responsiveness\n\n- The box is the density cell both ways, and its baseline matches a labelled Button’s. The icon is centred.\n- On touch screens, prefer the comfortable density. A dense box is smaller than the Icon block’s hit area, an open point.\n\n### Hierarchy\n\n- Takes Importance and Anticipation. Most icon buttons are tertiary.\n\n### Localization\n\n- Translate the accessible name and the Tooltip.\n- Mirror directional icons in right-to-left layouts.\n\n### Animation\n\n- No colour transitions under `prefers-reduced-motion: reduce`, as for Button.\n\n### Accessibility and keyboard\n\n- Name it with an accessible label or a reference; the icon is hidden from assistive technology.\n- Focusable with Button’s focus ring; `Enter` or `Space` runs it; a panel trigger exposes whether the panel is expanded.",
    anatomyDsl:
      "---\nnode:\n  uri: global.component.icon_button\n  styles:\n    # The box padding is not bound: the step the design uses is not in the\n    # token scale.\n    layout.type: inline-flex\n    layout.align: center\n    layout.justify: center\n    # Tertiary is the baseline importance: no channel routes the Importance\n    # family, so Primary's solid fill and light icon and Secondary's border are\n    # not represented.\n    # Surface comes first because every semantic ghost fill equals the plain\n    # ghost fill on a given surface, so only the surface changes the colour.\n    appearance.background: [surface.color.foreground.ghost, modifier.color.foreground.ghost, color.foreground.ghost]\n    # Semantic and Layer 2 state fills have tokens of their own that no channel\n    # carries, so only the neutral ones are bound.\n    appearance.background@hover: color.foreground.ghost.hover\n    appearance.background@active: color.foreground.ghost.active\n    appearance.background@disabled: color.foreground.ghost.disabled\n    # Focus is not drawn in the design; these follow Button's focus ring.\n    appearance.outline.width@focus: 2px\n    appearance.outline.style@focus: solid\n    appearance.outline.color@focus: [modifier.color.focusRing, color.focusRing, currentColor]\n    appearance.outline.offset@focus: 2px\n  edges:\n    - node:\n        role: icon wrapper\n        styles:\n          layout.type: flex\n          layout.align: center\n          layout.justify: center\n          # Sized to the line height of the primary text style, so the box\n          # matches a labelled Button's.\n          size.width: 1.5rem\n          size.height: 1.5rem\n        edges:\n          - switch:\n              on: props\n              cases:\n                - node:\n                    uri: global.component.icon\n                    styles:\n                      size.width: dimension.200\n                      size.height: dimension.200\n                      typography.color: [modifier.color.icon, color.icon]\n                      # Read as the button's disabled state, not the icon's own.\n                      typography.color@disabled: color.icon.disabled\n                - node:\n                    uri: global.subcomponent.spinner\n                    styles:\n                      # The design binds an icon-size variable that no symbol\n                      # declares, so the 1rem it resolves to is written.\n                      size.width: 1rem\n                      size.height: 1rem\n                      # Unlike the icon, the spinner stays neutral at every\n                      # semantic.\n                      typography.color: color.icon\n            relation:\n              cardinality: \"1\"\n              slotName: icon\n      relation:\n        cardinality: \"1\"",
    anatomyClassic:
      "## Anatomy\n\nhttps://www.figma.com/design/WGHcOmGMEUF9hMAEoRafL8/%F0%9F%93%95-Pragma---documentation-visuals?node-id=16815-113803&t=FVgUlkIoF2WqMxUb-1\n\n## Styling\n\nhttps://www.figma.com/design/WGHcOmGMEUF9hMAEoRafL8/%F0%9F%93%95-Pragma---documentation-visuals?node-id=16815-113814&t=p9CZhyZhtj4yH19f-1",
    decisionLog: null,
    "subcomponents(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.icon_button:subcomponents(first:24)",
    },
    "specializedBies(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.icon_button:specializedBies(first:24)",
    },
    "inheritsFroms(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.icon_button:inheritsFroms(first:24)",
    },
    "modifierFamilies(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24)",
    },
    summary:
      "An icon button is a square [Button](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-8SdtbQUhTr) with one icon and no visible label. Use it for common actions with a recognizable icon, such as edit or delete in a table row, a settings panel trigger, or toolbar actions. Its baseline matches that of a labelled [Button](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-8SdtbQUhTr), and it is always named and paired with a [Tooltip](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-ONb9LwkGvW).",
    version: null,
    "documentationStages(first:1)": {
      __ref:
        "client:https://ds.canonical.com/global.component.icon_button:documentationStages(first:1)",
    },
    tier: {
      __ref: "https://ds.canonical.com/global",
    },
    properties: {
      __refs: [
        "client:https://ds.canonical.com/global.component.icon_button:properties:0",
        "client:https://ds.canonical.com/global.component.icon_button:properties:1",
        "client:https://ds.canonical.com/global.component.icon_button:properties:2",
      ],
    },
    "variants(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.icon_button:variants(first:24)",
    },
    "variantOfs(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.icon_button:variantOfs(first:24)",
    },
  },
  "client:https://ds.canonical.com/global.component.icon_button:_meta": {
    __id: "client:https://ds.canonical.com/global.component.icon_button:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.component.icon_button",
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
  "client:https://ds.canonical.com/global.component.icon_button:subcomponents(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:subcomponents(first:24)",
      __typename: "SubcomponentConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.icon_button:subcomponents(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.icon_button:subcomponents(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:subcomponents(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.icon_button:specializedBies(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:specializedBies(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.icon_button:specializedBies(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.icon_button:specializedBies(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:specializedBies(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.icon_button:inheritsFroms(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:inheritsFroms(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.component.icon_button:inheritsFroms(first:24):edges:0",
        ],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.icon_button:inheritsFroms(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.icon_button:inheritsFroms(first:24):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:inheritsFroms(first:24):edges:0",
      __typename: "UIBlockEdge",
      node: {
        __ref: "https://ds.canonical.com/global.component.button",
      },
    },
  "https://ds.canonical.com/global.component.button": {
    __id: "https://ds.canonical.com/global.component.button",
    __typename: "Component",
    uri: "https://ds.canonical.com/global.component.button",
    name: "Button",
    _meta: {
      __ref: "client:https://ds.canonical.com/global.component.button:_meta",
    },
  },
  "client:https://ds.canonical.com/global.component.button:_meta": {
    __id: "client:https://ds.canonical.com/global.component.button:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.component.button",
  },
  "client:https://ds.canonical.com/global.component.icon_button:inheritsFroms(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:inheritsFroms(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24)",
      __typename: "ModifierFamilyConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24):edges:0",
          "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24):edges:1",
        ],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24):edges:0",
      __typename: "ModifierFamilyEdge",
      node: {
        __ref: "https://ds.canonical.com/global.modifier_family.anticipation",
      },
    },
  "https://ds.canonical.com/global.modifier_family.anticipation": {
    __id: "https://ds.canonical.com/global.modifier_family.anticipation",
    __typename: "ModifierFamily",
    uri: "https://ds.canonical.com/global.modifier_family.anticipation",
    name: "Anticipation",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.modifier_family.anticipation:_meta",
    },
    "modifiers(first:100)": {
      __ref:
        "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100)",
    },
  },
  "client:https://ds.canonical.com/global.modifier_family.anticipation:_meta": {
    __id: "client:https://ds.canonical.com/global.modifier_family.anticipation:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.modifier_family.anticipation",
  },
  "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100)":
    {
      __id: "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100)",
      __typename: "ModifierConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100):edges:0",
          "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100):edges:1",
          "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100):edges:2",
        ],
      },
    },
  "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100):edges:0",
      __typename: "ModifierEdge",
      node: {
        __ref: "https://ds.canonical.com/global.modifier.caution",
      },
    },
  "https://ds.canonical.com/global.modifier.caution": {
    __id: "https://ds.canonical.com/global.modifier.caution",
    __typename: "SemanticModifier",
    uri: "https://ds.canonical.com/global.modifier.caution",
    name: "Caution",
    _meta: {
      __ref: "client:https://ds.canonical.com/global.modifier.caution:_meta",
    },
  },
  "client:https://ds.canonical.com/global.modifier.caution:_meta": {
    __id: "client:https://ds.canonical.com/global.modifier.caution:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.modifier.caution",
  },
  "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100):edges:1":
    {
      __id: "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100):edges:1",
      __typename: "ModifierEdge",
      node: {
        __ref: "https://ds.canonical.com/global.modifier.constructive",
      },
    },
  "https://ds.canonical.com/global.modifier.constructive": {
    __id: "https://ds.canonical.com/global.modifier.constructive",
    __typename: "SemanticModifier",
    uri: "https://ds.canonical.com/global.modifier.constructive",
    name: "Constructive",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.modifier.constructive:_meta",
    },
  },
  "client:https://ds.canonical.com/global.modifier.constructive:_meta": {
    __id: "client:https://ds.canonical.com/global.modifier.constructive:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.modifier.constructive",
  },
  "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100):edges:2":
    {
      __id: "client:https://ds.canonical.com/global.modifier_family.anticipation:modifiers(first:100):edges:2",
      __typename: "ModifierEdge",
      node: {
        __ref: "https://ds.canonical.com/global.modifier.destructive",
      },
    },
  "https://ds.canonical.com/global.modifier.destructive": {
    __id: "https://ds.canonical.com/global.modifier.destructive",
    __typename: "SemanticModifier",
    uri: "https://ds.canonical.com/global.modifier.destructive",
    name: "Destructive",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.modifier.destructive:_meta",
    },
  },
  "client:https://ds.canonical.com/global.modifier.destructive:_meta": {
    __id: "client:https://ds.canonical.com/global.modifier.destructive:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.modifier.destructive",
  },
  "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24):edges:1":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24):edges:1",
      __typename: "ModifierFamilyEdge",
      node: {
        __ref: "https://ds.canonical.com/global.modifier_family.importance",
      },
    },
  "https://ds.canonical.com/global.modifier_family.importance": {
    __id: "https://ds.canonical.com/global.modifier_family.importance",
    __typename: "ModifierFamily",
    uri: "https://ds.canonical.com/global.modifier_family.importance",
    name: "Importance",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.modifier_family.importance:_meta",
    },
    "modifiers(first:100)": {
      __ref:
        "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100)",
    },
  },
  "client:https://ds.canonical.com/global.modifier_family.importance:_meta": {
    __id: "client:https://ds.canonical.com/global.modifier_family.importance:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.modifier_family.importance",
  },
  "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100)":
    {
      __id: "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100)",
      __typename: "ModifierConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100):edges:0",
          "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100):edges:1",
          "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100):edges:2",
        ],
      },
    },
  "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100):edges:0",
      __typename: "ModifierEdge",
      node: {
        __ref: "https://ds.canonical.com/global.modifier.primary",
      },
    },
  "https://ds.canonical.com/global.modifier.primary": {
    __id: "https://ds.canonical.com/global.modifier.primary",
    __typename: "SemanticModifier",
    uri: "https://ds.canonical.com/global.modifier.primary",
    name: "Primary",
    _meta: {
      __ref: "client:https://ds.canonical.com/global.modifier.primary:_meta",
    },
  },
  "client:https://ds.canonical.com/global.modifier.primary:_meta": {
    __id: "client:https://ds.canonical.com/global.modifier.primary:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.modifier.primary",
  },
  "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100):edges:1":
    {
      __id: "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100):edges:1",
      __typename: "ModifierEdge",
      node: {
        __ref: "https://ds.canonical.com/global.modifier.secondary",
      },
    },
  "https://ds.canonical.com/global.modifier.secondary": {
    __id: "https://ds.canonical.com/global.modifier.secondary",
    __typename: "SemanticModifier",
    uri: "https://ds.canonical.com/global.modifier.secondary",
    name: "Secondary",
    _meta: {
      __ref: "client:https://ds.canonical.com/global.modifier.secondary:_meta",
    },
  },
  "client:https://ds.canonical.com/global.modifier.secondary:_meta": {
    __id: "client:https://ds.canonical.com/global.modifier.secondary:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.modifier.secondary",
  },
  "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100):edges:2":
    {
      __id: "client:https://ds.canonical.com/global.modifier_family.importance:modifiers(first:100):edges:2",
      __typename: "ModifierEdge",
      node: {
        __ref: "https://ds.canonical.com/global.modifier.tertiary",
      },
    },
  "https://ds.canonical.com/global.modifier.tertiary": {
    __id: "https://ds.canonical.com/global.modifier.tertiary",
    __typename: "SemanticModifier",
    uri: "https://ds.canonical.com/global.modifier.tertiary",
    name: "Tertiary",
    _meta: {
      __ref: "client:https://ds.canonical.com/global.modifier.tertiary:_meta",
    },
  },
  "client:https://ds.canonical.com/global.modifier.tertiary:_meta": {
    __id: "client:https://ds.canonical.com/global.modifier.tertiary:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.modifier.tertiary",
  },
  "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:modifierFamilies(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.icon_button:documentationStages(first:1)":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:documentationStages(first:1)",
      __typename: "TagConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.component.icon_button:documentationStages(first:1):edges:0",
        ],
      },
    },
  "client:https://ds.canonical.com/global.component.icon_button:documentationStages(first:1):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:documentationStages(first:1):edges:0",
      __typename: "TagEdge",
      node: {
        __ref: "https://ds.canonical.com/tag.needscoredocumentation",
      },
    },
  "https://ds.canonical.com/tag.needscoredocumentation": {
    __id: "https://ds.canonical.com/tag.needscoredocumentation",
    __typename: "Tag",
    _meta: {
      __ref: "client:https://ds.canonical.com/tag.needscoredocumentation:_meta",
    },
    uri: "https://ds.canonical.com/tag.needscoredocumentation",
  },
  "client:https://ds.canonical.com/tag.needscoredocumentation:_meta": {
    __id: "client:https://ds.canonical.com/tag.needscoredocumentation:_meta",
    __typename: "EntityMeta",
    title: "needs:core_documentation",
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
  "client:https://ds.canonical.com/global.component.icon_button:properties:0": {
    __id: "client:https://ds.canonical.com/global.component.icon_button:properties:0",
    __typename: "Property",
    name: "anticipation",
    propertyType: "choice",
    optional: true,
    defaultValue: null,
    constraints: "Affects background and border",
    summary: "Consumes the Anticipation family.",
  },
  "client:https://ds.canonical.com/global.component.icon_button:properties:1": {
    __id: "client:https://ds.canonical.com/global.component.icon_button:properties:1",
    __typename: "Property",
    name: "label",
    propertyType: "text",
    optional: false,
    defaultValue: null,
    constraints: null,
    summary: "The accessible name, as text or a reference to an element.",
  },
  "client:https://ds.canonical.com/global.component.icon_button:properties:2": {
    __id: "client:https://ds.canonical.com/global.component.icon_button:properties:2",
    __typename: "Property",
    name: "icon",
    propertyType: "choice",
    optional: false,
    defaultValue: null,
    constraints: null,
    summary: "The icon, the button's only visible content.",
  },
  "client:https://ds.canonical.com/global.component.icon_button:variants(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:variants(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.icon_button:variants(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.icon_button:variants(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:variants(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.icon_button:variantOfs(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:variantOfs(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.icon_button:variantOfs(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.icon_button:variantOfs(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.icon_button:variantOfs(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
} as unknown as RecordMap;

export default componentEntityRecordsIconButton;
