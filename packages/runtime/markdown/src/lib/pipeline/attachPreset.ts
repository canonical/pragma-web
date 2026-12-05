import type { Pluggable } from "unified";
import type { PluginContext, PresetPlugin, Transformer } from "./types.js";

/**
 * Attach the plugins of a preset to a context, as a unified processor would,
 * and return the transformers they give back, in order.
 *
 * The presets hold plain plugins and `[plugin, options]` pairs only, so this
 * is all of `use` the pipeline needs.
 */
export default function attachPreset<Tree>(
  preset: readonly Pluggable[],
  context: PluginContext,
): Transformer<Tree>[] {
  const transformers: Transformer<Tree>[] = [];
  for (const pluggable of preset) {
    const [plugin, options] = (
      Array.isArray(pluggable) ? pluggable : [pluggable]
    ) as [PresetPlugin<Tree>, unknown];
    const transformer = plugin.call(context, options);
    if (transformer) {
      transformers.push(transformer);
    }
  }
  return transformers;
}
