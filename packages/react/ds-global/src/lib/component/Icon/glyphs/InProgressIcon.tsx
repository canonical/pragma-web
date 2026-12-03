// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `in-progress` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { InProgressIcon } from "@canonical/react-ds-global";`
 */
export default function InProgressIcon(
  props: IconComponentProps,
): ReactElement {
  return (
    <Icon {...props} icon="in-progress">
      {(id) => (
        <>
          <defs>
            <mask id={`${id}-progress-mask`}>
              <rect width="16" height="16" fill="white" />
              <path
                d="M8 3.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zM8 5a3 3 0 100 6 3 3 0 000-6z"
                fill="black"
                fillRule="nonzero"
                opacity=".5"
              />
              <path
                d="M8.15 5.004l-.037-1.502L8 3.5a4.5 4.5 0 11-4.43 5.3h1.538A3.001 3.001 0 0011 8a3 3 0 00-2.85-2.996z"
                fill="black"
              />
            </mask>
          </defs>
          <g>
            <circle
              fill="currentColor"
              cx="8"
              cy="8"
              r="7"
              mask={`url(#${id}-progress-mask)`}
            />
          </g>
        </>
      )}
    </Icon>
  );
}
