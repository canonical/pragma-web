# Request stack

Import `@canonical/lit-desk/RequestStack`. Keep one step per line in a pre or one per list item in an ordered list. Text stays visible without scripts.

```html
<desk-request-stack label="Read one page">
  <pre>Reader -> Menu: Choose Plan
Menu -> Browser: Follow the link
Browser: Open the document
Browser --> Reader: Display the plan
Note: No server is required</pre>
</desk-request-stack>
```

A solid arrow calls another layer and a dashed arrow answers. A single name denotes a local action. The transcript keeps the same reading order. To specify lane order, set layers to an array of names. Assign steps to override the source with typed objects (kind, label, from, to and optional note). Use view="transcript" to start in text mode. Without steps or parsable markup the default slot remains visible.
