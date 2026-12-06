import type { MarkdownComponents } from "../../lib/index.js";
import Aside from "./Aside.svelte";
import Badge from "./Badge.svelte";
import Callout from "./Callout.svelte";
import Counter from "./Counter.svelte";
import Emphasis from "./Emphasis.svelte";
import Icon from "./Icon.svelte";
import Link from "./Link.svelte";
import Probe from "./Probe.svelte";
import SpreadingButton from "./SpreadingButton.svelte";
import SpreadingInput from "./SpreadingInput.svelte";
import SpreadingLink from "./SpreadingLink.svelte";
import Tab from "./Tab.svelte";
import Tabs from "./Tabs.svelte";

/**
 * The corpus components of `@canonical/markdown-core/testing`, in Svelte,
 * with no element overrides.
 */
export const corpusComponents: MarkdownComponents = {
  Badge,
  Callout,
  Icon,
  Link,
  Tab,
  Tabs,
};

export {
  Aside,
  Counter,
  Emphasis,
  Probe,
  SpreadingButton,
  SpreadingInput,
  SpreadingLink,
};
