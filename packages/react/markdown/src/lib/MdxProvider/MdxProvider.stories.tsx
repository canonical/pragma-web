import { evaluateSync } from "@mdx-js/mdx";
import type { Meta, StoryObj } from "@storybook/react-vite";
import * as runtime from "react/jsx-runtime";
import { MDX_PLUGINS } from "../createMdxVitePreset/constants.js";
import { storyComponents, tagDocument } from "../Markdown/fixtures.js";
import { useMDXComponents } from "./hooks/index.js";
import MdxProvider from "./Provider.js";

/**
 * An MDX page. In an application it is a file compiled at build time by
 * `createMdxVitePreset`; here the same text is compiled with the same plugins
 * when the story loads, since Storybook compiles `.mdx` files as its own docs
 * pages.
 */
const { default: Page } = evaluateSync(tagDocument, {
  ...runtime,
  ...MDX_PLUGINS,
  // The package's hook reads the same map as `MdxProvider`; its type is
  // narrower than the one MDX declares.
  useMDXComponents: useMDXComponents as never,
});

const meta = {
  title: "MdxProvider",
  component: MdxProvider,
} satisfies Meta<typeof MdxProvider>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Full MDX, drawn through the same components map as `Markdown`. */
export const MdxPage: Story = {
  args: { components: storyComponents, children: null },
  render: () => (
    <MdxProvider components={storyComponents}>
      <Page />
    </MdxProvider>
  ),
};
