// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `minimize` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { MinimizeIcon } from "@canonical/react-ds-global";`
 */
export default function MinimizeIcon(props: IconComponentProps): ReactElement {
  return (
    <Icon {...props} icon="minimize">
      <g>
        <path
          d="M7.25 13.5H5.75V11.3105L2.03027 15.0303L0.969727 13.9697L4.68945 10.25H2.5V8.75H7.25V13.5Z"
          fill="currentColor"
        />
        <path
          d="M15.0303 2.03027L11.3105 5.75H13.5V7.25H8.75V2.5H10.25V4.68945L13.9697 0.969727L15.0303 2.03027Z"
          fill="currentColor"
        />
      </g>
    </Icon>
  );
}
