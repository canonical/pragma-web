// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `cluster-host` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { ClusterHostIcon } from "@canonical/react-ds-global";`
 */
export default function ClusterHostIcon(
  props: IconComponentProps,
): ReactElement {
  return (
    <Icon {...props} icon="cluster-host">
      {(id) => (
        <g>
          <path
            id={`${id}-path8`}
            style={{
              clipRule: "evenodd",
              fill: "currentColor",
              fillRule: "evenodd",
            }}
            d="M 8,1.0722656 4.1542969,3.2929688 V 7.03125 L 1.1953125,8.7402344 v 4.4394536 l 3.84375,2.220703 L 8,13.689453 l 2.958984,1.710938 3.845704,-2.220703 V 8.7402344 L 11.845703,7.03125 V 3.2929688 Z m 0,1.7324219 2.345703,1.3535156 V 6.8652344 L 8,8.21875 5.6542969,6.8652344 V 4.1582031 Z M 5.0390625,8.2519531 7.1132812,9.4492188 V 12.46875 L 5.0390625,13.667969 2.6953125,12.3125 V 9.6054688 Z m 5.9199215,0 2.345704,1.3535157 V 12.3125 L 10.958984,13.667969 8.8847656,12.46875 V 9.4492188 Z"
          />
        </g>
      )}
    </Icon>
  );
}
