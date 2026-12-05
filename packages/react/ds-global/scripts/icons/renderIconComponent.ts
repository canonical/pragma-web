import { GENERATED_NOTICE, LINE_WIDTH } from "./constants.js";
import extractContent from "./extractContent.js";
import formatComponentName from "./formatComponentName.js";
import hasSeveralRoots from "./hasSeveralRoots.js";
import indentTags from "./indentTags.js";
import parseJsxTag from "./parseJsxTag.js";
import scopeIds from "./scopeIds.js";

/**
 * Renders the component source of one icon: the shared `Icon` with the icon's
 * SVG content inline. Content that holds ids of its own is a function of the
 * symbol id, so every stamp scopes them.
 */
export default function renderIconComponent(
  iconName: string,
  svg: string,
): string {
  const { content, hasInternalIds } = scopeIds(
    iconName,
    extractContent(iconName, svg),
  );
  const tags = (content.match(/<[^>]+>/g) ?? []).map(parseJsxTag);
  const component = formatComponentName(iconName);
  let body: string;
  if (!hasInternalIds) {
    body = indentTags(tags, 3);
  } else if (hasSeveralRoots(tags)) {
    body = `      {(id) => (\n        <>\n${indentTags(tags, 5)}\n        </>\n      )}`;
  } else {
    body = `      {(id) => (\n${indentTags(tags, 4)}\n      )}`;
  }
  const signature = `export default function ${component}(props: IconComponentProps): ReactElement {`;
  const declaration =
    signature.length <= LINE_WIDTH
      ? signature
      : `export default function ${component}(\n  props: IconComponentProps,\n): ReactElement {`;
  return `${GENERATED_NOTICE}
import type { ReactElement } from "react";
import Icon from "../Icon.js";
import type { IconComponentProps } from "../types.js";

/**
 * The \`${iconName}\` icon of \`@canonical/ds-assets\`, drawn inline.
 *
 * \`import { ${component} } from "@canonical/react-ds-global";\`
 */
${declaration}
  return (
    <Icon {...props} icon="${iconName}">
${body}
    </Icon>
  );
}
`;
}
