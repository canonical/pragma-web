// This file is generated: run `bun run generate:icons` to change it.
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The `starred` icon of `@canonical/ds-assets`, drawn inline.
 *
 * `import { StarredIcon } from "@canonical/react-ds-global";`
 */
export default function StarredIcon(props: IconComponentProps): ReactElement {
  return (
    <Icon {...props} icon="starred">
      {(id) => (
        <>
          <g clipPath={`url(#${id}-clip0_3017_95)`}>
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M8.00009 13L3.29809 15.627L4.19609 10.063L0.39209 6.123L5.64909 5.312L8.00009 0.25L10.3511 5.312L15.6081 6.123L11.8041 10.063L12.7021 15.627L8.00009 13Z"
              fill="currentColor"
            />
          </g>
          <defs>
            <clipPath id={`${id}-clip0_3017_95`}>
              <rect width="16" height="16" fill="currentColor" />
            </clipPath>
          </defs>
        </>
      )}
    </Icon>
  );
}
