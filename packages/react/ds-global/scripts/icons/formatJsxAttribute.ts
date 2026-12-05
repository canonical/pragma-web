import { ID_PLACEHOLDER } from "./constants.js";
import convertToCamelCase from "./convertToCamelCase.js";
import formatStyleObject from "./formatStyleObject.js";

/**
 * Respells one SVG attribute in JSX. A value that holds the id placeholder
 * becomes a template literal over the `id` the content function receives.
 */
export default function formatJsxAttribute(
  name: string,
  value: string,
): string {
  if (name === "style") return `style=${formatStyleObject(value)}`;
  const jsxName = name === "xmlns" ? name : convertToCamelCase(name);
  if (value.includes(ID_PLACEHOLDER)) {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: writes a template literal into the generated source
    const template = value.replaceAll(ID_PLACEHOLDER, "${id}");
    return `${jsxName}={\`${template}\`}`;
  }
  return `${jsxName}="${value}"`;
}
