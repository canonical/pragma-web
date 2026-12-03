// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `fullscreen` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { FullscreenIcon } from "@canonical/react-ds-global";`
 */
export default function FullscreenIcon(
  props: IconComponentProps,
): ReactElement {
  return (
    <Icon {...props} icon="fullscreen">
      <g>
        <path
          d="M13.5 13.5H10.25V15H13.75C14.4404 15 15 14.4404 15 13.75V10.25H13.5V13.5Z"
          fill="currentColor"
        />
        <path
          d="M1 13.75C1 14.4404 1.55964 15 2.25 15H5.75V13.5H2.5V10.25H1V13.75Z"
          fill="currentColor"
        />
        <path
          d="M10.25 2.5H13.5V5.75H15V2.25C15 1.55964 14.4404 1 13.75 1H10.25V2.5Z"
          fill="currentColor"
        />
        <path
          d="M2.25 1C1.55964 1 1 1.55964 1 2.25V5.75H2.5V2.5H5.75V1H2.25Z"
          fill="currentColor"
        />
      </g>
    </Icon>
  );
}
