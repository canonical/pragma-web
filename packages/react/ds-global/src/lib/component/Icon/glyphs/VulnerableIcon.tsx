// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `vulnerable` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { VulnerableIcon } from "@canonical/react-ds-global";`
 */
export default function VulnerableIcon(
  props: IconComponentProps,
): ReactElement {
  return (
    <Icon {...props} icon="vulnerable">
      <g>
        <path
          d="M8.5 10C8.74546 10 8.94985 10.1769 8.99219 10.4102L9 10.5V11.5C9 11.7455 8.82309 11.9499 8.58984 11.9922L8.5 12H7.5C7.25454 12 7.05015 11.8231 7.00781 11.5898L7 11.5V10.5C7 10.2545 7.17691 10.0501 7.41016 10.0078L7.5 10H8.5Z"
          fill="currentColor"
        />
        <path d="M9 4V8.5H7V4H9Z" fill="currentColor" />
        <path
          d="M8 1C11.866 1 15 4.13401 15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1ZM8 2.5C4.96243 2.5 2.5 4.96243 2.5 8C2.5 11.0376 4.96243 13.5 8 13.5C11.0376 13.5 13.5 11.0376 13.5 8C13.5 4.96243 11.0376 2.5 8 2.5Z"
          fillRule="evenodd"
          clipRule="evenodd"
          fill="currentColor"
        />
      </g>
    </Icon>
  );
}
