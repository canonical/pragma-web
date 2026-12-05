// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `triaged` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { TriagedIcon } from "@canonical/react-ds-global";`
 */
export default function TriagedIcon(props: IconComponentProps): ReactElement {
  return (
    <Icon {...props} icon="triaged">
      <g>
        <path
          d="M12.0303 6.03027L7 11.0605L3.96973 8.03027L5.03027 6.96973L7 8.93945L10.9697 4.96973L12.0303 6.03027Z"
          fill="currentColor"
        />
        <path d="M15 1V2.5H1V1H15Z" fill="currentColor" />
        <path d="M15 13.45V14.95H1V13.45H15Z" fill="currentColor" />
      </g>
    </Icon>
  );
}
