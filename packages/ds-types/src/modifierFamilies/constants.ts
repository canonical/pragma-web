// This file is generated: run `bun run generate:modifier-families` to change it.
export const MODIFIER_FAMILIES = {
  /** @implements ds:global.modifier_family.anticipation */
  anticipation: ["constructive", "caution", "destructive"],
  /** @implements ds:global.modifier_family.color */
  color: ["light", "dark"],
  /** @implements ds:global.modifier_family.color_vision */
  color_vision: ["typical", "protan", "deutan", "tritan", "achromat"],
  /** @implements ds:global.modifier_family.contrast */
  contrast: ["standard", "more", "less"],
  /** @implements ds:global.modifier_family.density */
  density: ["comfortable", "dense"],
  /** @implements ds:global.modifier_family.emphasis */
  emphasis: ["muted", "highlighted", "branded"],
  /** @implements ds:global.modifier_family.importance */
  importance: ["primary", "secondary", "tertiary"],
  /** @implements ds:global.modifier_family.lifecycle */
  lifecycle: ["planned", "in_progress", "completed", "failed"],
  /** @implements ds:global.modifier_family.release */
  release: ["experimental", "alpha", "beta", "stable"],
  /** @implements ds:global.modifier_family.severity */
  severity: ["information", "warning", "error"],
  /** @implements ds:global.modifier_family.support */
  support: ["lts", "deprecated", "end_of_life"],
  /** @implements ds:global.modifier_family.surface */
  surface: ["layer1", "layer2", "layer3", "contrasted"],
} as const;
