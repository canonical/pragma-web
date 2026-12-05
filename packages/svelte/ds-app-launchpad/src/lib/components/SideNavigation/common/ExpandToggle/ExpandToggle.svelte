<script lang="ts">
  import { ExpandSideNavIcon } from "@canonical/svelte-icons";
  import { ButtonPrimitive } from "../../../common/ButtonPrimitive/index.js";
  import "./styles.css";
  import type { ExpandToggleProps } from "./types.js";

  const componentCssClassName = "ds side-navigation-expand-toggle";

  let { class: className, ...rest }: ExpandToggleProps = $props();
</script>

<ButtonPrimitive class={[componentCssClassName, className]} {...rest}>
  <ExpandSideNavIcon class="expand-icon" />
</ButtonPrimitive>
