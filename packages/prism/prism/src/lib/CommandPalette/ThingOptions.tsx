import { type ReactElement, useLayoutEffect } from "react";
import { useLazyLoadQuery } from "react-relay";
import { useProjection } from "../projection/index.js";
import { Row } from "../Row/index.js";
import {
  type PrismSearchQuery,
  prismSearchQuery,
} from "../searchQuery/index.js";
import type { ThingOptionProps, ThingOptionsProps } from "./types.js";

const componentCssClassName = "prism-command-palette";

function ThingOption({
  node,
  index,
  id,
  selected,
  choices,
  onChoose,
}: ThingOptionProps): ReactElement {
  const { uri, home } = useProjection(node, "row");
  const choose = home === undefined ? undefined : () => onChoose(home, uri);

  // The palette opens the active thing on Enter through this; a thing with
  // no page registers nothing. Before paint, like the count.
  useLayoutEffect(() => {
    if (!choose) return;

    choices.set(index, choose);
    return () => {
      if (choices.get(index) === choose) choices.delete(index);
    };
  }, [choices, index, choose]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox owns the keyboard; an option is chosen with the arrow keys and Enter
    <div
      aria-disabled={choose ? undefined : true}
      aria-selected={selected}
      className={`${componentCssClassName}-option`}
      id={id}
      onClick={choose}
      role="option"
      tabIndex={-1}
    >
      <Row linked={false} node={node} />
    </div>
  );
}

/**
 * The palette's things: a group of options after the lenses, one row each.
 * A thing whose class has no home route is listed but cannot be chosen.
 */
export default function ThingOptions({
  variables,
  start,
  active,
  optionId,
  choices,
  fetchKey,
  onCount,
  onChoose,
}: ThingOptionsProps): ReactElement | null {
  const { search } = useLazyLoadQuery<PrismSearchQuery>(
    prismSearchQuery,
    variables,
    { fetchKey },
  );
  const count = search.edges.length;

  // Before the browser paints, so the arrow keys never meet a list longer
  // than the palette knows about. The palette is never open on the server.
  useLayoutEffect(() => {
    onCount(count);
  }, [count, onCount]);

  useLayoutEffect(() => () => onCount(0), [onCount]);

  return count > 0 ? (
    // biome-ignore lint/a11y/useSemanticElements: a group of options inside a listbox is a div with the group role; a fieldset groups form controls
    <div aria-label="Things" role="group">
      {search.edges.map(({ node }, index) => (
        <ThingOption
          choices={choices}
          id={optionId(start + index)}
          index={start + index}
          // A provider may list a thing twice; its place keeps keys unique.
          // biome-ignore lint/suspicious/noArrayIndexKey: the place is part of the key, beside the thing's IRI
          key={`${index}:${node.uri}`}
          node={node}
          onChoose={onChoose}
          selected={start + index === active}
        />
      ))}
    </div>
  ) : null;
}
