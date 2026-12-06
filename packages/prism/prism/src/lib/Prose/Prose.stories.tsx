import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import {
  button,
  GraphSite,
  LinkedText,
  link,
  Thing,
} from "../../testing/graph/index.js";
import Prose from "./Prose.js";

function ProseStory({
  text,
  lang,
  mention = false,
}: {
  readonly text: string;
  readonly lang?: string;
  readonly mention?: boolean;
}): ReactElement {
  return (
    <div dir={lang === "ar" ? "rtl" : undefined} lang={lang}>
      <GraphSite>
        {mention ? (
          <Thing id={button.uri}>
            {(node) => (
              <LinkedText
                mentions={[{ uri: button.uri, curie: "ds:Button", node }]}
                text={text}
              />
            )}
          </Thing>
        ) : (
          <Prose>{text}</Prose>
        )}
      </GraphSite>
    </div>
  );
}

const meta = {
  title: "Projections/Prose",
  component: ProseStory,
  args: {
    text: "Start the action with a [button](ds:Button). To go elsewhere, use a [link](ds:Link) instead.\n\nA second paragraph, with *markup* left as written.",
  },
} satisfies Meta<typeof ProseStory>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Without a site's text component: plain paragraphs, no markup read. */
export const PlainText: Story = {};

/**
 * A site's text component given a mention: the link to the button is its
 * chip, the other link keeps its words.
 */
export const SiteTextWithMention: Story = {
  args: {
    mention: true,
    text: `Start the action with a [button](ds:Button). To go elsewhere, use a [link](${link._meta.curie}).`,
  },
};

/** In a right-to-left language. */
export const RightToLeft: Story = {
  args: {
    lang: "ar",
    mention: true,
    text: "ابدأ الإجراء باستخدام [زر](ds:Button)، وللانتقال استخدم [رابطًا](ds:Link).",
  },
};
