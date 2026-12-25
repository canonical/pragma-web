import {
  Children,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useId,
} from "react";
import { useRovingItem, useRovingStop } from "../../../common/index.js";
import {
  useHydrationFocusHandoff,
  useIsHydrated,
} from "../../../hooks/index.js";
import { Entry, Segment, type SegmentProps } from "../common/index.js";
import type { QueryChipFault } from "../common/types.js";
import type { UseQueryChipProps, UseQueryChipResult } from "./types.js";

/** One of the chip's children, with a key that is stable across renders. */
type Part = { key: string; node: ReactNode };

/**
 * Lists the chip's children in order, looking through fragments. Each part
 * keeps the key it was given, so a host that keys its Entry keeps the same
 * input as parts settle before it.
 */
const listParts = (children: ReactNode, prefix = ""): Part[] =>
  Children.toArray(children).flatMap((child, index) => {
    const key = `${prefix}${isValidElement(child) ? child.key : index}`;
    return isValidElement<{ children?: ReactNode }>(child) &&
      child.type === Fragment
      ? listParts(child.props.children, `${key}/`)
      : [{ key, node: child }];
  });

/** Whether a child is a Segment. */
const isSegment = (node: ReactNode): node is ReactElement<SegmentProps> =>
  isValidElement(node) && node.type === Segment;

/** Whether a child is an Entry. */
const isEntry = (node: ReactNode): node is ReactElement<QueryChipFault> =>
  isValidElement(node) && node.type === Entry;

/**
 * Works out what a query chip renders from its parts: checks the
 * composition, gives each part its role and description ids, and builds the
 * group and the remove control.
 *
 * @note Impure: moves the remove link's focus to the button that replaces it
 * as scripts take over.
 *
 * @returns The parts with their context, the plain-text descriptions, and
 * the group's and the remove control's props and refs.
 */
export default function useQueryChip(
  ...[
    children,
    {
      disabled = false,
      id,
      label,
      severity,
      onRemove,
      removeHref,
      removeLabel,
    } = {},
  ]: UseQueryChipProps
): UseQueryChipResult {
  const isMounted = useIsHydrated();
  // A host drops the remove link's address once scripts run: the button that
  // replaces it takes the link's focus, or a reader on it is left on nothing.
  const { outgoing: removeLink, successor: removeButton } =
    useHydrationFocusHandoff(isMounted);
  const baseId = useId();
  const parts = listParts(children);
  const isRoving = useRovingStop() !== undefined;
  const entryCount = parts.filter((part) => isEntry(part.node)).length;
  const hasEntry = entryCount > 0;
  const firstPart = parts.find((part) => isSegment(part.node));
  const isInteractive =
    hasEntry ||
    parts.some((part) => isSegment(part.node) && part.node.props.onActivate);
  // A read-only chip's one toolbar item. An interactive chip's stays out of
  // the tab order: the host's Delete key is its keyboard path.
  const removeItem = useRovingItem(`${id}:remove`);

  if (isInteractive && !isRoving) {
    throw new Error(
      "QueryChip: an interactive chip lives inside a roving toolbar.",
    );
  }
  if (isRoving && id === undefined) {
    throw new Error("QueryChip: `id` is required inside a roving toolbar.");
  }
  if (isInteractive && label === undefined) {
    throw new Error(
      "QueryChip: `label` is required while a part is interactive.",
    );
  }
  if (!firstPart) {
    throw new Error("QueryChip: a chip holds at least one QueryChip.Segment.");
  }
  // Found by isSegment above.
  const firstSegment = firstPart.node as ReactElement<SegmentProps>;
  if (entryCount > 1) {
    throw new Error("QueryChip: a chip holds at most one QueryChip.Entry.");
  }
  // The first Segment is the toolbar item the host lands on.
  if (isInteractive && !firstSegment.props.onActivate) {
    throw new Error(
      "QueryChip: the first Segment needs `onActivate` while a part is interactive.",
    );
  }

  const isPartFocusable = isMounted && isInteractive;
  // A reference speaks a description only from a control that takes focus.
  const isRemoveFocusable =
    removeLabel !== undefined &&
    !disabled &&
    (removeHref !== undefined || isMounted);
  const isRefused = severity === "error";
  // From the part's place, not its key, which may hold whitespace an id
  // reference would split on.
  const findDescriptionId = (part: Part) => `${baseId}-${parts.indexOf(part)}`;
  const isFault = (part: Part): boolean =>
    (isSegment(part.node) || isEntry(part.node)) &&
    Boolean(part.node.props.invalid);
  const faultIds = parts
    .filter((part) => part !== firstPart && isFault(part))
    .map(findDescriptionId);
  // While no part takes focus, as on a read-only chip or any chip before
  // scripts run, the remove control carries the refused chip's reason and
  // every fault, which no part can speak. No Entry renders then.
  const removeDescribedBy =
    isPartFocusable || !isRemoveFocusable
      ? undefined
      : [
          ...(isRefused && firstSegment.props.description ? [firstPart] : []),
          ...parts.filter((part) => isSegment(part.node) && isFault(part)),
        ]
          .filter((part, index, list) => list.indexOf(part) === index)
          .map(findDescriptionId)
          .join(" ") || undefined;
  // A plain-text Segment's description is referenced by the first Segment,
  // for a fault, while the parts take focus; by the remove control, for the
  // reason or a fault, while they do not.
  const isReferenced = (part: Part): boolean =>
    isPartFocusable
      ? !disabled && isFault(part)
      : isRemoveFocusable &&
        (isFault(part) || (isRefused && part === firstPart));

  return {
    parts: parts.map((part) => ({
      key: part.key,
      node: part.node,
      context: {
        id,
        isMounted,
        disabled,
        isRefusedReason: isRefused && part === firstPart,
        descriptionId: findDescriptionId(part),
        // Only a first Segment that takes focus speaks the faults.
        faultIds: part === firstPart && !disabled ? faultIds : [],
      },
    })),
    descriptions: parts.flatMap((part) =>
      isSegment(part.node) &&
      part.node.props.description &&
      !(isMounted && part.node.props.onActivate)
        ? [
            {
              key: `${part.key}-description`,
              id: findDescriptionId(part),
              text: part.node.props.description,
              isReferenced: isReferenced(part),
            },
          ]
        : [],
    ),
    groupProps: isPartFocusable
      ? {
          role: "group",
          "aria-label": label,
        }
      : {},
    removeProps: {
      ...(isMounted ? removeItem : undefined),
      className: "remove",
      "aria-label": removeLabel,
      "aria-describedby": removeDescribedBy,
      onClick: (event) => onRemove?.(event),
    },
    removeLink,
    removeButton,
    isRemoveLink: removeHref !== undefined && !disabled,
    isRemoveInert: disabled || !isMounted,
  };
}
