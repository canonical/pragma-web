/**
 * A thing's slots with a label that can name it: the graph's label when it
 * has any text, else the thing's compact name, else its IRI. A link or a
 * heading with no text has no accessible name.
 */
export default function withLabel<TSlots extends { readonly label: string }>(
  slots: TSlots,
  curie: string,
  uri: string,
): TSlots {
  const label = slots.label.trim() || curie.trim() || uri;

  return label === slots.label ? slots : { ...slots, label };
}
