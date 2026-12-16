import type { ComponentProps } from "react";

/**
 * Props for `CanonicalLogo`. The logo owns its mark, so it takes only the
 * native props of its root `<span>`, which reach the element unchanged.
 */
export type CanonicalLogoProps = Omit<ComponentProps<"span">, "children">;
