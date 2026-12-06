import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import {
  button,
  GraphSite,
  link,
  type MentionsTestQuery,
  mentionsTestQuery,
} from "../../testing/graph/index.js";
import Prose from "./Prose.js";

function MentioningText({
  text,
  lang,
}: {
  readonly text: string;
  readonly lang?: string;
}): ReactElement {
  return (
    <div dir={lang === "ar" ? "rtl" : undefined} lang={lang}>
      <GraphSite>
        <Mentions text={text} />
      </GraphSite>
    </div>
  );
}

function Mentions({ text }: { readonly text: string }): ReactElement {
  const { first, second } = useLazyLoadQuery<MentionsTestQuery>(
    mentionsTestQuery,
    { first: link.uri, second: button.uri },
  );
  const mentions = [first, second].filter(
    (thing): thing is NonNullable<typeof thing> => thing != null,
  );

  return <Prose mentions={mentions}>{text}</Prose>;
}

const meta = {
  title: "Projections/Prose",
  component: MentioningText,
  args: {
    text: "Start the action with a [button](ds:Button). To go elsewhere, use a [link](ds:Link) instead: ds:Link written bare stays text, and [a name nothing was given for](ds:Tokens) keeps its words.",
  },
} satisfies Meta<typeof MentioningText>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Links to mentioned things become their chips, with their own labels. */
export const Mentions_: Story = { name: "Mentions" };

/** Plain Markdown with no mention. */
export const PlainMarkdown: Story = {
  args: {
    text: "Some *emphasis*, some `code`, and [an ordinary link](https://ubuntu.com).\n\n- a list\n- of two",
  },
};

/** In a right-to-left language. */
export const RightToLeft: Story = {
  args: {
    lang: "ar",
    text: "ابدأ الإجراء باستخدام [زر](ds:Button)، وللانتقال استخدم [رابطًا](ds:Link).",
  },
};
