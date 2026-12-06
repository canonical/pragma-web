import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { useLazyLoadQuery } from "react-relay";
import {
  button,
  GraphSite,
  LinkedText,
  link,
  type MentionsTestQuery,
  mentionsTestQuery,
} from "../../testing/graph/index.js";
import Prose from "./Prose.js";

function MentioningText({
  text,
  lang,
  siteText = false,
}: {
  readonly text: string;
  readonly lang?: string;
  readonly siteText?: boolean;
}): ReactElement {
  return (
    <div dir={lang === "ar" ? "rtl" : undefined} lang={lang}>
      <GraphSite Text={siteText ? LinkedText : undefined}>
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
    text: "Start the action with a [button](ds:Button). To go elsewhere, use a [link](ds:Link) instead.\n\nA second paragraph, with *markup* left as written.",
  },
} satisfies Meta<typeof MentioningText>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Without a site's text component: plain paragraphs, no markup read. */
export const PlainText: Story = {};

/** With a site's text component that draws mentions as chips. */
export const SiteText: Story = { args: { siteText: true } };

/** In a right-to-left language. */
export const RightToLeft: Story = {
  args: {
    lang: "ar",
    siteText: true,
    text: "ابدأ الإجراء باستخدام [زر](ds:Button)، وللانتقال استخدم [رابطًا](ds:Link).",
  },
};
