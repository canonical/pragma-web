// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `email` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { EmailIcon } from "@canonical/react-ds-global";`
 */
export default function EmailIcon(props: IconComponentProps): ReactElement {
  return (
    <Icon {...props} icon="email">
      {(id) => (
        <g>
          <path
            d="M 2.5,2 C 1.6715708,2 1,2.6715708 1,3.5 v 9 C 1,13.328399 1.6715708,14 2.5,14 h 11 c 0.828399,0 1.5,-0.671601 1.5,-1.5 v -9 C 15,2.6715708 14.328399,2 13.5,2 Z m 0,1.5 h 11 V 4.2695312 L 8.5566406,9.2109375 8.4726563,9.2851563 C 8.1790465,9.503006 7.7623535,9.4772072 7.4960937,9.2109375 L 2.5,4.2148437 Z m 0,2.8359375 3.9355469,3.9375005 0.1289062,0.11914 c 0.8839991,0.757099 2.2158952,0.717659 3.0527344,-0.11914 L 13.5,6.390625 V 12.5 h -11 z"
            style={{
              clipRule: "evenodd",
              fill: "currentColor",
              fillRule: "evenodd",
            }}
            id={`${id}-path2`}
          />
        </g>
      )}
    </Icon>
  );
}
