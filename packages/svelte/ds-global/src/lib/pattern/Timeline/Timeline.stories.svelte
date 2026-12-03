<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { Timeline as Component } from "./index.js";

  const { Story } = defineMeta({
    title: "patterns/Timeline",
    component: Component,
    tags: ["autodocs"],
    argTypes: {
      children: { control: false },
    },
  });
</script>

<!-- Default timeline with multiple events showing actor, datetime, and description. -->
<Story name="Default">
  {#snippet template({ children: _, ...args })}
    <Component {...args}>
      <Component.Content>
        <Component.Event actor="John Doe" datetime="January 15, 2024">
          Created the initial document draft
        </Component.Event>
        <Component.Event actor="Jane Smith" datetime="January 16, 2024">
          Reviewed and added comments
        </Component.Event>
        <Component.Event actor="John Doe" datetime="January 17, 2024">
          Addressed feedback and updated content
        </Component.Event>
        <Component.Event actor="Jane Smith" datetime="January 18, 2024">
          Approved the final version
        </Component.Event>
      </Component.Content>
    </Component>
  {/snippet}
</Story>

<!-- Timeline events with criticality levels for status indication. -->
<Story name="WithCriticality">
  {#snippet template({ children: _, ...args })}
    <Component {...args}>
      <Component.Content>
        <Component.Event
          actor="System"
          datetime="10:00 AM"
          criticality="information"
        >
          Deployment started
        </Component.Event>
        <Component.Event
          actor="System"
          datetime="10:05 AM"
          criticality="success"
        >
          Build completed successfully
        </Component.Event>
        <Component.Event
          actor="System"
          datetime="10:10 AM"
          criticality="warning"
        >
          Performance degradation detected
        </Component.Event>
        <Component.Event actor="System" datetime="10:15 AM" criticality="error">
          Service unavailable - rollback initiated
        </Component.Event>
      </Component.Content>
    </Component>
  {/snippet}
</Story>

<!-- Minimal timeline events without actor or datetime metadata. -->
<Story name="MinimalEvents">
  {#snippet template({ children: _, ...args })}
    <Component {...args}>
      <Component.Content>
        <Component.Event>First event happened</Component.Event>
        <Component.Event>Second event occurred</Component.Event>
        <Component.Event>Third event completed</Component.Event>
      </Component.Content>
    </Component>
  {/snippet}
</Story>

<!-- Timeline events with datetime but no actor. -->
<Story name="WithDatetimeOnly">
  {#snippet template({ children: _, ...args })}
    <Component {...args}>
      <Component.Content>
        <Component.Event datetime="9:00 AM">Morning standup</Component.Event>
        <Component.Event datetime="12:00 PM">Lunch break</Component.Event>
        <Component.Event datetime="2:00 PM">Code review</Component.Event>
        <Component.Event datetime="5:00 PM">End of day wrap-up</Component.Event>
      </Component.Content>
    </Component>
  {/snippet}
</Story>

<!-- Timeline with a single event. -->
<Story name="SingleEvent">
  {#snippet template({ children: _, ...args })}
    <Component {...args}>
      <Component.Content>
        <Component.Event actor="Admin" datetime="Today">
          Account created
        </Component.Event>
      </Component.Content>
    </Component>
  {/snippet}
</Story>
