// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `chart` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { ChartIcon } from "@canonical/react-ds-global";`
 */
export default function ChartIcon(props: IconComponentProps): ReactElement {
  return (
    <Icon {...props} icon="chart">
      <g>
        <path
          d="M3.75 13.25H14V14.75H3.5C2.80964 14.75 2.25 14.1904 2.25 13.5V2H3.75V13.25Z"
          fill="currentColor"
        />
        <path d="M6.75 12H5.25V6H6.75V12Z" fill="currentColor" />
        <path d="M9.75 12H8.25V4H9.75V12Z" fill="currentColor" />
        <path d="M12.75 12H11.25V8H12.75V12Z" fill="currentColor" />
      </g>
    </Icon>
  );
}
