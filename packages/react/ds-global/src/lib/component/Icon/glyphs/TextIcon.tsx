// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `text` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { TextIcon } from "@canonical/react-ds-global";`
 */
export default function TextIcon(props: IconComponentProps): ReactElement {
  return (
    <Icon {...props} icon="text">
      <g>
        <path d="M15 14H1V12.5H15V14Z" fill="currentColor" />
        <path d="M7 3.5H4.75V8.75H3.25V3.5H1V2H7V3.5Z" fill="currentColor" />
        <path d="M15 8.75H8V7.25H15V8.75Z" fill="currentColor" />
        <path d="M15 3.5H11V2H15V3.5Z" fill="currentColor" />
      </g>
    </Icon>
  );
}
