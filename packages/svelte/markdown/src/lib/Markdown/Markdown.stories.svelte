<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import Markdown from "./Markdown.svelte";
  import {
    fallbackDocument,
    plainDocument,
    storyComponents,
    tagDocument,
  } from "./story.fixtures.js";

  const { Story } = defineMeta({
    title: "Markdown",
    component: Markdown,
    tags: ["autodocs"],
    argTypes: {
      components: { control: false },
    },
  });
</script>

<!-- Plain Markdown: the components map has no capitalised key. -->
<Story name="Plain Markdown" args={{ source: plainDocument }} />

<!--
  Markdown with tags: the capitalised keys of the components map, `Callout`
  and `Counter`, are the tags the text may use.
-->
<Story
  name="With tags"
  args={{ source: tagDocument, components: storyComponents }}
/>

<!--
  A text with a problem in its tags (here a raw `<kbd>`) is drawn as plain
  Markdown, silently. `readMarkdown` returns the problem.
-->
<Story
  name="Falls back to plain Markdown"
  args={{ source: fallbackDocument, components: storyComponents }}
/>
