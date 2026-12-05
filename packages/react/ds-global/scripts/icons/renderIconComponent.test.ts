import { describe, expect, it } from "vitest";
import renderIconComponent from "./renderIconComponent.js";

describe("renderIconComponent", () => {
  it("renders a component on the shared Icon", () => {
    const source = renderIconComponent(
      "box",
      '<svg viewBox="0 0 16 16"><g id="box"><path d="M0 0"/></g></svg>',
    );
    expect(source).toContain(
      "export default function BoxIcon(props: IconComponentProps): ReactElement {",
    );
    expect(source).toContain('<Icon {...props} icon="box">\n      <g>');
    expect(source).toContain(
      '`import { BoxIcon } from "@canonical/react-ds-global";`',
    );
  });

  it("wraps a long signature", () => {
    const source = renderIconComponent(
      "a-very-long-icon-name-for-the-signature",
      '<svg viewBox="0 0 16 16"><path d="M0 0"/></svg>',
    );
    expect(source).toContain(
      "export default function AVeryLongIconNameForTheSignatureIcon(\n  props: IconComponentProps,\n): ReactElement {",
    );
  });

  it("passes the symbol id to content with ids of its own", () => {
    const source = renderIconComponent(
      "sample",
      `<svg viewBox='0 0 16 16'>
        <g id="sample" clip-path="url(#clip)">
          <path fill-rule="evenodd" style="fill:currentColor;fill-rule:evenodd"/>
        </g>
        <clipPath id="clip"><rect width="16" height="16"/></clipPath>
      </svg>`,
    );
    expect(source).toContain("{(id) => (\n        <>");
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the generated source holds a template literal
    expect(source).toContain("<g clipPath={`url(#${id}-clip)`}>");
    expect(source).toContain(
      '<path\n              fillRule="evenodd"\n              style={{ fill: "currentColor", fillRule: "evenodd" }}\n            />',
    );
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the generated source holds a template literal
    expect(source).toContain("<clipPath id={`${id}-clip`}>");
  });

  it("passes the symbol id to a single root with ids of its own", () => {
    const source = renderIconComponent(
      "one",
      '<svg viewBox="0 0 16 16"><g id="one"><mask id="m"></mask></g></svg>',
    );
    expect(source).toContain("{(id) => (\n        <g>");
  });
});
