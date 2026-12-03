<script lang="ts" module>
  import { Content, Event } from "./common/index.js";

  export const payloadText = "Payload";

  export {
    actorSnippet,
    conditionalEventItems,
    datetimeSnippet,
    errorEvent,
    eventItems,
    orderedEvent,
    payload,
    singleEvent,
    twoEvents,
    twoPeopleEvents,
  };
</script>

{#snippet twoEvents()}
  <Content>
    <Event>Event 1</Event>
    <Event>Event 2</Event>
  </Content>
{/snippet}

{#snippet singleEvent()}
  <Content>
    <Event>Event</Event>
  </Content>
{/snippet}

{#snippet orderedEvent()}
  <Content>
    <Event data-testid="event" actor="Actor" datetime="2024-01-01">
      Payload
    </Event>
  </Content>
{/snippet}

{#snippet actorSnippet()}<strong>Snippet actor</strong>{/snippet}
{#snippet datetimeSnippet()}<span>Snippet time</span>{/snippet}

{#snippet twoPeopleEvents()}
  <Content>
    <Event actor="John" datetime="2024-01-15">Created document</Event>
    <Event actor="Jane" datetime="2024-01-16">Approved document</Event>
  </Content>
{/snippet}

{#snippet errorEvent()}
  <Content>
    <Event criticality="error">Error event</Event>
  </Content>
{/snippet}

{#snippet payload()}{payloadText}{/snippet}

{#snippet eventItems()}
  <Event>Event 1</Event>
  <Event>Event 2</Event>
{/snippet}

{#snippet conditionalEventItems()}
  <Event>Event 1</Event>
  {#if false}
    <Event>Event 2</Event>
  {/if}
{/snippet}
