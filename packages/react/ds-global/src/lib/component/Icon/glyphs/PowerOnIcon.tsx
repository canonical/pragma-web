// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `power-on` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { PowerOnIcon } from "@canonical/react-ds-global";`
 */
export default function PowerOnIcon(props: IconComponentProps): ReactElement {
  return (
    <Icon {...props} icon="power-on">
      {(id) => (
        <g>
          <defs>
            <mask id={`${id}-power-on-mask`}>
              <rect width="16" height="16" fill="black" />
              <circle cx="8" cy="8" r="8" fill="white" />
              <path
                d="M10.488 2.538a6.001 6.001 0 11-5.033.027v1.723a4.5 4.5 0 105.033-.039V2.54zM8.75.591V7h-1.5V.855L8.75.59z"
                fill="black"
              />
            </mask>
          </defs>
          <rect
            width="16"
            height="16"
            fill="currentColor"
            mask={`url(#${id}-power-on-mask)`}
          />
        </g>
      )}
    </Icon>
  );
}
