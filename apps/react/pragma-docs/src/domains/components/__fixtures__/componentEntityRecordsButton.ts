/** Relay store captured from ComponentEntityQuery for ds:global.component.button, count 24. */
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";

const componentEntityRecordsButton = {
  "client:root": {
    __id: "client:root",
    __typename: "__Root",
    'component(uri:"ds:global.component.button")': {
      __ref: "https://ds.canonical.com/global.component.button",
    },
    'subcomponent(uri:"ds:global.component.button")': null,
  },
  "https://ds.canonical.com/global.component.button": {
    __id: "https://ds.canonical.com/global.component.button",
    __typename: "Component",
    name: "Button",
    uri: "https://ds.canonical.com/global.component.button",
    _meta: {
      __ref: "client:https://ds.canonical.com/global.component.button:_meta",
    },
    usage:
      "Use buttons for meaningful interactions that transform, submit, or manipulate data, such as: \n\n- Submitting forms\n- Deleting items\n- Processing payments\n- Updating settings\n\nActions represent state changes in the application rather than simple navigation.\n\nButtons help establish clear visual hierarchy by signaling the most important actions available to users at any given moment. This hierarchy is critical to effective interface design. Users should immediately understand what action they're expected to take. \n\nWhile buttons should primarily trigger actions, they can occasionally be used for navigation when the context demands it. This is most appropriate for high-priority conversion points, such as call-to-action buttons in hero sections that direct users to, for example, sign-up flows or landing pages. In these cases, the button represents a key user journey rather than standard navigation. \n\n### When to use\n\n- For actions that transform, submit, or manipulate data\n- To draw attention to the most important action on a page or section\n- For high-priority conversion points or key user journeys\n- When the interaction represents a meaningful state change in the application\n\n### When not to use\n\n- For simple navigation between pages (use links instead)\n- When you already have a primary button visible in the current viewport (consider using secondary or tertiary button styles instead)\n- For multiple competing actions of equal importance (reconsider your information architecture and prioritize one clear primary action)\n\n### Call to actions\n\nAlmost always, there is an action that the user needs to perform on a page. Guide users toward the main action within the user flow that you have designed. **This means being opinionated about what action the user should be performing and using that as the primary call to action.** Rather than presenting users with an overwhelming array of choices, you should clearly signal the intended path forward. As a result, the main action on any given page should, in most cases, be represented by a primary button.\n\nBe deliberate about the number of calls-to-action you present. Each additional CTA dilutes the user's focus and makes it harder for them to decide what to do. Ideally, limit pages to as few CTAs as possible so users clearly understand their intended path forward. **As a rule of thumb, there should almost never be more than one primary button visible in the user's viewport at a time.** \n\nWhen multiple primary buttons compete for attention simultaneously, the hierarchy collapses and users face decision paralysis. If you find yourself needing multiple primary actions in view, reconsider whether they're all truly primary and whether some could be deprioritized or removed entirely.",
    guidelines:
      '# Button hierarchy\n\nEach button variant signals a different level of emphasis. Choose the variant that matches the role of the action on the page.\n\n\n\n**Primary**\n\nUse the primary variant for primary calls to action. Typical examples include the main action on an app’s table page, the hero call to action on a website.  It also confirms non-destructive actions, such as submitting a form or proceeding to the next step.\n\n**Secondary**\n\nUse the secondary variant for secondary actions paired with a primary button. Apply it when no single action on the page should dominate. Use it when all actions share the same level of importance, or when the user may or may not choose to act.\n\n**Tertiary**\n\nUse the tertiary variant for tertiary actions paired with a more prominent button, such as “Back” or “Cancel”. It holds the lowest level of emphasis, so only use it when the element is clearly a button. In practice, this means pairing it with other buttons. Icon-only buttons are often base buttons.\n\n  \n**Brand**\n\nUse the brand variant for actions and call to actions that live in an editorial setting, like sites or documentation tiers.  All button levels are available as a brand version.\n\n**Anticipation modifier family**\n\n**Constructive**\n\nUse the constructive modifier for buttons whose actions create something new, such as a new instance, a new machine, or a new row, if you need to emphasize the constructive/additive nature of it.  \n  \n**Destructive**\n\nUse the the destructive modifier to warn the user that a destructive, irreversible action will be triggered.\n\n\n\n**Combinations**\n\nShow at most one primary button, whether default or using modifiers, in a given view. Supplement it with secondary or tertiary buttons as needed, and make sure the primary button reflects the main action you want the user to take. If all actions share the same level of importance and you do not want to direct the user to a specific one, use secondary buttons. Always pair tertiary buttons with other buttons.  \n\n\n# Button order and alignment\n\n~~Right-align buttons when:~~\n\n- ~~The action moves the user forward in a flow, such as forms, wizards, or checkout~~\n- ~~The button appears in a modal dialog or confirmation window~~\n- ~~The button appears in a settings or configuration panel~~\n- ~~The button completes or submits something~~\n- ~~The position follows the natural end of task after scanning content left to right~~\n\n~~Left-align buttons when:~~\n\n- ~~The button continues left-aligned content, such as a hero, card, or marketing block~~\n- ~~The action is a “Back” or “Cancel” that returns users to a previous state~~\n- ~~The button appears in an article page or a content-heavy context where buttons are secondary to the text~~\n\n# [IconButton](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-1G-7Wdwa2L) \n\nWhen space is limited and the actions have recognizable icons, buttons may use an icon without text. Reserve for very common actions such as delete, edit, or close. Always pair an icon-only button with a [Tooltip](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-ONb9LwkGvW) that states the action clearly.  Add a delay to the [Tooltip](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-ONb9LwkGvW) so it does not interrupt the user.\n\n# When to disable buttons\n\nYou should keep buttons enabled by default so users always know how to proceed. Disable a button only when the action is clearly unavailable and the reason why it is unavailable is clear. You must ensure users understand why it is disabled and how to move forward. Pair the disabled button with a [Tooltip](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-ll01ZL3SIS) that explains why the action is unavailable.  \n\n### In action bars\n\nDisabling a button in an [ActionBar](https://docs.superhuman.com/d/_dNyzE_TLZDh#_tugrid-20dWwIHYhx/_rui-DNCIjMUiuB) is allowed once all alternative options to keep the button enabled or remove the button completely have been discarded. The disabling rule also applies to actions available through a contextual menu.\n\nIf an action is not available, the button can be kept enabled and clicking it should trigger a modal with more information and an potential solution action. However, keeping the button enabled may cause confusion and repeated erroneous clicks by the user. \n\n### In forms\n\nBy default , buttons should not be disabled in forms. In forms you may disable a button only in situations where the form is short and all the required fields are visible without scrolling. \n\nThis matters most for form submissions. Users may miss a required field in longer or more complex forms, so a disabled submit button can leave them stuck without a clear reason. If you disable the button, make the cause visible; otherwise, keep it enabled and let validation feedback guide users to the mistake. \n\n# Dual buttons\n\nOpposing actions can sometimes be combined into a single button, such as play and pause in a video player. The icon or label should reflect the action that will occur when the user presses the button. If the media is playing, show the pause icon. If it is paused, show the play icon. This aligns with user intent, because users select an action, not a status.\n\n# Text in buttons\n\nWrite button labels as a verb plus noun in sentence case, with no punctuation. Use clear, action-oriented language that names the outcome, such as "Get Ubuntu Pro" rather than a generic "Submit". When a button relates to a nearby heading, match the language so the action reads as a direct answer. For example, on a card with the heading "Would you like to save your changes?", label the button "Save changes".\n\n# Accessibility\n\n## Built-in\n\n### Semantic foundation: HTML and Aria labels\n\n- In some contexts, it may be necessary to indicate to the user that a button is in a pressed state, such as when a button opens a contextual menu. This can be done by adding `aria-pressed="true"` to the button with JavaScript when the button is clicked, and removed when necessary.\n- Loading buttons use `aria-busy="true"` to indicate loading/pending state to screen readers. While loading, the interactions are blocked and the componet uses `aria-disabled="true"` to indicate the element is not currently interactive. The buttons should not become `disabled` while loading, because this would drop focus for keyboard/screen reader users. \n\n### Visual and motion\n\n- Text color ensures 4.5:1 contrast with the foreground, and foreground color ensures3 :1 contrast with the background\n- Animations are disabled when `prefers-reduced-motion: reduce` is set\n\n### \n\n## Consumer responsibilities\n\n### **Keyboard navigation and focus order** \n\n- As the button is interactable it should be focused.\n- After the button is activated ensure the focus is set correctly based on the type of action the button performs. See [W3C WAI-ARIA Authoring Practices Button Design Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) for a list of examples.\n- Once focussed, the associated action should be executed if the `Enter` or `Space` key is pressed.\n\n\n\n## Accessibility references\n\nFor loading/disabled settings:\n\n- [MDN reference](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-busy)\n- [Example of another DS that does this](https://diceui.com/docs/utilities/radix/pending#accessibility)',
    anatomyDsl:
      '---\n# Authored 2026-09-13 from @canonical/react-ds-global src/lib/component/Button/styles.css on .ds.button\n# Every list is the reference\'s own var() chain, in order. The button reads the\n# modifier CHANNEL generically — it knows no particular importance class — so\n# the channel is consumed by name wherever the implementation reads it.\nnode:\n  uri: global.component.button\n  styles:\n    layout.position: relative\n    layout.type: inline-flex\n    layout.align: center\n    layout.justify: center\n    interaction.cursor: pointer\n    interaction.cursor@disabled: not-allowed\n    appearance.border.style: solid\n    appearance.border.width: dimension.stroke.thickness.medium\n    # The primary foreground fills the background, through the channel that\n    # importance provides it on.\n    # reads --modifier-surface first; no symbol declares it.\n    appearance.background: [modifier.color.foreground.primary, color.foreground.primary]\n    # reads --modifier-surface-hover / -active / -disabled first; no symbol\n    # declares any of the three.\n    appearance.background@hover: color.foreground.primary.hover\n    appearance.background@active: color.foreground.primary.active\n    appearance.background@disabled: color.foreground.primary.disabled\n    # The border is always present at the nominal width and colour-mixed to\n    # transparent when the importance hides it; --modifier-outline is the 0/1\n    # flag that does the mixing, and no symbol declares it.\n    appearance.border.color: [modifier.color.border, color.border.highlighted, color.border]\n    # reads --modifier-color-border-disabled first; no symbol declares it.\n    appearance.border.color@disabled: color.border.highlighted.disabled\n    typography.color: [modifier.color.text, color.text]\n    # reads --modifier-color-text-disabled first; no symbol declares it.\n    typography.color@disabled: color.text.disabled\n    # The label is the typography.text.primary composite: family, size,\n    # weight and letter-spacing all come from it.\n    typography.font: typography.text.primary\n    typography.align: center\n    typography.decoration: none\n    spacing.gap: dimension.100   # --button-gap, between the icon and the label\n    # 16px each side, the action inset the button plays. A leading icon tightens\n    # the start side to --dimension-100, which is a conditional the anatomy does\n    # not carry.\n    spacing.internal.inline.start: dimension.200  # --button-padding-inline-start\n    spacing.internal.inline.end: dimension.200    # --button-padding-inline-end\n    motion.property: "background-color, color, border-color"\n    # The transition reads --motion-duration-fast and --motion-easing-standard;\n    # both bindings are dropped because no symbol declares either name and\n    # neither var() carries a literal fallback.\n    # reads --focus-outline-width first; no symbol declares it, so the chain\'s\n    # own literal is what is left.\n    appearance.outline.width@focus: 2px\n    appearance.outline.style@focus: solid\n    appearance.outline.color@focus: [modifier.color.focusRing, color.focusRing, currentColor]\n    # reads --focus-outline-offset first; no symbol declares it.\n    appearance.outline.offset@focus: 2px\n    # The `.link` variant (transparent chrome, underlined link text) is the\n    # separate ButtonLink block (ds:global.component.button_link), not a case\n    # of this tree.\n  edges:\n    - node:\n        role: icon\n        styles:\n          layout.type: inline-flex\n          layout.align: center\n          layout.alignSelf: center\n          layout.justify: center\n          layout.flex.shrink: 0\n          # reads --icon-size, a component-local size declared as 1em at :root.\n          size.width: 1em\n          size.height: 1em\n          # The icon has its own colour channel, distinct from the label\'s, and\n          # falls through to the colour it inherits.\n          typography.color: [modifier.color.icon, modifier.color.text, currentColor]\n          # reads --modifier-color-icon-disabled first; no symbol declares it.\n          typography.color@disabled: color.icon.disabled\n      relation:\n        cardinality: "0..1"\n        slotName: icon\n    - node:\n        role: label text\n      relation:\n        cardinality: "1"\n        slotName: label\n    - node:\n        role: loading spinner\n        styles:\n          layout.position: absolute\n          layout.type: inline-flex\n          layout.align: center\n          layout.justify: center\n          layout.offset.top: 0\n          layout.offset.right: 0\n          layout.offset.bottom: 0\n          layout.offset.left: 0\n      relation:\n        # Present only while loading, when the icon and the label stay in the\n        # DOM at `visibility: hidden` so the button keeps its width.\n        cardinality: "0..1"',
    anatomyClassic:
      "## Anatomy\n\nhttps://www.figma.com/design/WGHcOmGMEUF9hMAEoRafL8/%F0%9F%93%95-Pragma---documentation-visuals?node-id=2093-5214&t=hZuG5NMGmwurwbXa-1\n\n## Styling\n\nhttps://www.figma.com/design/WGHcOmGMEUF9hMAEoRafL8/%F0%9F%93%95-Pragma---documentation-visuals?node-id=2378-8459&t=hZuG5NMGmwurwbXa-1",
    decisionLog: null,
    "subcomponents(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.button:subcomponents(first:24)",
    },
    "specializedBies(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.button:specializedBies(first:24)",
    },
    "inheritsFroms(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.button:inheritsFroms(first:24)",
    },
    "modifierFamilies(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24)",
    },
    summary:
      "Buttons trigger actions within an interface, typically involving data transformation or manipulation. They provide clear visual indicators of the primary actions users can perform on a page or section.",
    version: null,
    "documentationStages(first:1)": {
      __ref:
        "client:https://ds.canonical.com/global.component.button:documentationStages(first:1)",
    },
    tier: {
      __ref: "https://ds.canonical.com/global",
    },
    properties: {
      __refs: [
        "client:https://ds.canonical.com/global.component.button:properties:0",
        "client:https://ds.canonical.com/global.component.button:properties:1",
        "client:https://ds.canonical.com/global.component.button:properties:2",
        "client:https://ds.canonical.com/global.component.button:properties:3",
        "client:https://ds.canonical.com/global.component.button:properties:4",
      ],
    },
    "variants(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.button:variants(first:24)",
    },
    "variantOfs(first:24)": {
      __ref:
        "client:https://ds.canonical.com/global.component.button:variantOfs(first:24)",
    },
  },
  "client:https://ds.canonical.com/global.component.button:_meta": {
    __id: "client:https://ds.canonical.com/global.component.button:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.component.button",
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
  "client:https://ds.canonical.com/global.component.button:subcomponents(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.button:subcomponents(first:24)",
      __typename: "SubcomponentConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.button:subcomponents(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.button:subcomponents(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.button:subcomponents(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.button:specializedBies(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.button:specializedBies(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):edges:0",
          "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):edges:1",
          "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):edges:2",
        ],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):edges:0",
      __typename: "UIBlockEdge",
      node: {
        __ref: "https://ds.canonical.com/global.component.dropdown_button",
      },
    },
  "https://ds.canonical.com/global.component.dropdown_button": {
    __id: "https://ds.canonical.com/global.component.dropdown_button",
    __typename: "Component",
    uri: "https://ds.canonical.com/global.component.dropdown_button",
    name: "DropdownButton",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.component.dropdown_button:_meta",
    },
  },
  "client:https://ds.canonical.com/global.component.dropdown_button:_meta": {
    __id: "client:https://ds.canonical.com/global.component.dropdown_button:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.component.dropdown_button",
  },
  "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):edges:1":
    {
      __id: "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):edges:1",
      __typename: "UIBlockEdge",
      node: {
        __ref: "https://ds.canonical.com/global.component.icon_button",
      },
    },
  "https://ds.canonical.com/global.component.icon_button": {
    __id: "https://ds.canonical.com/global.component.icon_button",
    __typename: "Component",
    uri: "https://ds.canonical.com/global.component.icon_button",
    name: "IconButton",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global.component.icon_button:_meta",
    },
  },
  "client:https://ds.canonical.com/global.component.icon_button:_meta": {
    __id: "client:https://ds.canonical.com/global.component.icon_button:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.component.icon_button",
  },
  "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):edges:2":
    {
      __id: "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):edges:2",
      __typename: "UIBlockEdge",
      node: {
        __ref:
          "https://ds.canonical.com/global_dataviews.component.filter_button",
      },
    },
  "https://ds.canonical.com/global_dataviews.component.filter_button": {
    __id: "https://ds.canonical.com/global_dataviews.component.filter_button",
    __typename: "Component",
    uri: "https://ds.canonical.com/global_dataviews.component.filter_button",
    name: "FilterButton",
    _meta: {
      __ref:
        "client:https://ds.canonical.com/global_dataviews.component.filter_button:_meta",
    },
  },
  "client:https://ds.canonical.com/global_dataviews.component.filter_button:_meta":
    {
      __id: "client:https://ds.canonical.com/global_dataviews.component.filter_button:_meta",
      __typename: "EntityMeta",
      curie: "ds:global_dataviews.component.filter_button",
    },
  "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.button:specializedBies(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.button:inheritsFroms(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.button:inheritsFroms(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.button:inheritsFroms(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.button:inheritsFroms(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.button:inheritsFroms(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24)",
      __typename: "ModifierFamilyConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24):edges:0",
          "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24):edges:1",
        ],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24):edges:0",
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
  "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24):edges:1":
    {
      __id: "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24):edges:1",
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
  "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.button:modifierFamilies(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.button:documentationStages(first:1)":
    {
      __id: "client:https://ds.canonical.com/global.component.button:documentationStages(first:1)",
      __typename: "TagConnection",
      edges: {
        __refs: [
          "client:https://ds.canonical.com/global.component.button:documentationStages(first:1):edges:0",
        ],
      },
    },
  "client:https://ds.canonical.com/global.component.button:documentationStages(first:1):edges:0":
    {
      __id: "client:https://ds.canonical.com/global.component.button:documentationStages(first:1):edges:0",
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
  "client:https://ds.canonical.com/global.component.button:properties:0": {
    __id: "client:https://ds.canonical.com/global.component.button:properties:0",
    __typename: "Property",
    name: "variantSpecial",
    propertyType: "choice",
    optional: false,
    defaultValue: "default",
    constraints: "[default, special, exceptional]",
    summary: "?",
  },
  "client:https://ds.canonical.com/global.component.button:properties:1": {
    __id: "client:https://ds.canonical.com/global.component.button:properties:1",
    __typename: "Property",
    name: "anticipation",
    propertyType: "choice",
    optional: true,
    defaultValue: null,
    constraints: "Should affect background color and border",
    summary: "Buttons can consume the Anticipation modifier family",
  },
  "client:https://ds.canonical.com/global.component.button:properties:2": {
    __id: "client:https://ds.canonical.com/global.component.button:properties:2",
    __typename: "Property",
    name: "size",
    propertyType: "choice",
    optional: false,
    defaultValue: "default",
    constraints: null,
    summary:
      "Controls the size of the button. The smaller size can be used in places where space is at a premium.",
  },
  "client:https://ds.canonical.com/global.component.button:properties:3": {
    __id: "client:https://ds.canonical.com/global.component.button:properties:3",
    __typename: "Property",
    name: "icon",
    propertyType: "choice",
    optional: true,
    defaultValue: "no icon",
    constraints: null,
    summary:
      "Determines the icon that is being displayed in the button. Either text or an icon needs to be provided. If no text is provided but an icon is, it is an icon only button",
  },
  "client:https://ds.canonical.com/global.component.button:properties:4": {
    __id: "client:https://ds.canonical.com/global.component.button:properties:4",
    __typename: "Property",
    name: "content",
    propertyType: "text",
    optional: true,
    defaultValue: null,
    constraints: null,
    summary:
      "Determines the text that is being displayed in the button. Either text or an icon needs to be provided. If no text is provided but an icon is, it is an icon only button",
  },
  "client:https://ds.canonical.com/global.component.button:variants(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.button:variants(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.button:variants(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.button:variants(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.button:variants(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
  "client:https://ds.canonical.com/global.component.button:variantOfs(first:24)":
    {
      __id: "client:https://ds.canonical.com/global.component.button:variantOfs(first:24)",
      __typename: "UIBlockConnection",
      edges: {
        __refs: [],
      },
      pageInfo: {
        __ref:
          "client:https://ds.canonical.com/global.component.button:variantOfs(first:24):pageInfo",
      },
    },
  "client:https://ds.canonical.com/global.component.button:variantOfs(first:24):pageInfo":
    {
      __id: "client:https://ds.canonical.com/global.component.button:variantOfs(first:24):pageInfo",
      __typename: "PageInfo",
      hasNextPage: false,
    },
} as unknown as RecordMap;

export default componentEntityRecordsButton;
