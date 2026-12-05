import type { Decorator } from "@storybook/react-vite";
import { type ReactElement, type ReactNode, useEffect } from "react";
import type { DeferredPartsHold } from "../../testing/types.js";

/** Lets the hold go as its story unmounts. */
function ReleaseOnUnmount({
  hold,
  children,
}: {
  hold: DeferredPartsHold | undefined;
  children: ReactNode;
}): ReactElement {
  // @note Impure: releases the page's hold on unmount.
  useEffect(() => () => void hold?.release(), [hold]);
  return <>{children}</>;
}

/**
 * Release, as the story unmounts, the hold its loaders took as `hold` on
 * the parts loaded after hydration, so a page the play never ran on is
 * not left held.
 */
export default function withHeldParts(
  Story: Parameters<Decorator>[0],
  { loaded }: Parameters<Decorator>[1],
): ReactElement {
  return (
    <ReleaseOnUnmount hold={loaded["hold"] as DeferredPartsHold | undefined}>
      <Story />
    </ReleaseOnUnmount>
  );
}
