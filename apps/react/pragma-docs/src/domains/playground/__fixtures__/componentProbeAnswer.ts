/**
 * The graph server's answer to `ComponentProbeQuery` at the playground's
 * variables (`{ uri: "ds:global.component.button", count: 12 }`), as it went
 * over the wire: what the server's environment captures and the browser
 * replays. Regenerate by posting the query's text to a running graph server.
 */

const componentProbeAnswer = {
  data: {
    component: {
      uri: "https://ds.canonical.com/global.component.button",
      _meta: {
        curie: "ds:global.component.button",
      },
      name: "Button",
      summary:
        "Buttons trigger actions within an interface, typically involving data transformation or manipulation. They provide clear visual indicators of the primary actions users can perform on a page or section.",
      tier: {
        uri: "https://ds.canonical.com/global",
        name: "Global",
      },
      subcomponents: {
        edges: [],
      },
      modifierFamilies: {
        edges: [
          {
            node: {
              uri: "https://ds.canonical.com/global.modifier_family.anticipation",
              _meta: {
                curie: "ds:global.modifier_family.anticipation",
              },
              name: "Anticipation",
            },
          },
          {
            node: {
              uri: "https://ds.canonical.com/global.modifier_family.importance",
              _meta: {
                curie: "ds:global.modifier_family.importance",
              },
              name: "Importance",
            },
          },
        ],
      },
    },
  },
} as const;

export default componentProbeAnswer;
