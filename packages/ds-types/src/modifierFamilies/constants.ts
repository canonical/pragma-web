// This file is generated: run `bun run generate:modifier-families` to change it.
export const MODIFIER_FAMILIES = {
  /** @implements ds:global.modifier_family.anticipation */
  anticipation: ["constructive", "destructive", "caution"],
  /** @implements ds:global.modifier_family.color */
  color: ["dark", "light"],
  /** @implements ds:global.modifier_family.color_vision */
  color_vision: ["typical", "protan", "deutan", "tritan", "achromat"],
  /** @implements ds:global.modifier_family.contrast */
  contrast: ["standard", "more", "less"],
  /** @implements ds:global.modifier_family.density */
  density: ["comfortable", "dense"],
  /** @implements ds:global.modifier_family.emphasis */
  emphasis: ["muted", "highlighted", "branded"],
  /** @implements ds:global.modifier_family.importance */
  importance: ["tertiary", "secondary", "primary"],
  /** @implements ds:global.modifier_family.lifecycle */
  lifecycle: ["failed", "completed", "in_progress", "planned"],
  /** @implements ds:global.modifier_family.release */
  release: ["stable", "beta", "alpha", "experimental"],
  /** @implements ds:global.modifier_family.severity */
  severity: ["information", "warning", "error"],
  /** @implements ds:global.modifier_family.support */
  support: ["deprecated", "end_of_life", "lts"],
  /** @implements ds:global.modifier_family.surface */
  surface: ["layer3", "layer2", "layer1", "contrasted"],
} as const;
