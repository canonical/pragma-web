// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `stream-start-fill` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { StreamStartFillIcon } from "@canonical/react-ds-global";`
 */
export default function StreamStartFillIcon(
  props: IconComponentProps,
): ReactElement {
  return (
    <Icon {...props} icon="stream-start-fill">
      {(id) => (
        <g>
          <mask id={`${id}-stream-start-fill-mask`}>
            <rect width="16" height="16" fill="white" />
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M6.02197 4.45401V11.559L11.537 8.00001L6.02197 4.45401Z"
              fill="black"
            />
          </mask>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M8 1C9.85652 1 11.637 1.7375 12.9497 3.05025C14.2625 4.36301 15 6.14348 15 8C15 9.85652 14.2625 11.637 12.9497 12.9497C11.637 14.2625 9.85652 15 8 15C6.14348 15 4.36301 14.2625 3.05025 12.9497C1.7375 11.637 1 9.85652 1 8C1 6.14348 1.7375 4.36301 3.05025 3.05025C4.36301 1.7375 6.14348 1 8 1Z"
            fill="currentColor"
            mask={`url(#${id}-stream-start-fill-mask)`}
          />
        </g>
      )}
    </Icon>
  );
}
