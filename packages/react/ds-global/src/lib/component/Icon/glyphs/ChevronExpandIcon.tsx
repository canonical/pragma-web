// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `chevron-expand` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { ChevronExpandIcon } from "@canonical/react-ds-global";`
 */
export default function ChevronExpandIcon(
  props: IconComponentProps,
): ReactElement {
  return (
    <Icon {...props} icon="chevron-expand">
      <g>
        <path
          d="M12.0303 11.0303L8 15.0605L3.96973 11.0303L5.03027 9.96973L8 12.9395L10.9697 9.96973L12.0303 11.0303Z"
          fill="currentColor"
        />
        <path
          d="M3.96973 4.96973L8 0.939453L12.0303 4.96973L10.9697 6.03027L8 3.06055L5.03027 6.03027L3.96973 4.96973Z"
          fill="currentColor"
        />
        <path d="M15 7.25V8.75H1V7.25H15Z" fill="currentColor" />
      </g>
    </Icon>
  );
}
