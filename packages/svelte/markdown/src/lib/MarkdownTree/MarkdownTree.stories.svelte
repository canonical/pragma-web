<script lang="ts" module>
  import { readMarkdown } from "@canonical/markdown-core";
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { storyComponents, tagDocument } from "../Markdown/story.fixtures.js";
  import MarkdownTree from "./MarkdownTree.svelte";

  /** A tree read when the text was saved, and stored as JSON. */
  const storedTree = JSON.stringify(
    readMarkdown(tagDocument, { tags: Object.keys(storyComponents) }).tree,
  );

  const { Story } = defineMeta({
    title: "MarkdownTree",
    component: MarkdownTree,
    tags: ["autodocs"],
    argTypes: {
      tree: { control: false },
      components: { control: false },
    },
  });
</script>

<!--
  A tree read ahead of time, as when the text was saved, read back from
  storage and drawn with no parser.
-->
<Story
  name="Tree read ahead of time"
  args={{ tree: JSON.parse(storedTree), components: storyComponents }}
/>
