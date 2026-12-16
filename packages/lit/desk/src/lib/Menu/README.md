# Desk menu

Assign an array of @canonical/ds-types Item objects to items. Use stable, unique URLs or keys. A page may link anywhere, including across desks. A branch with a root URL drills down by default. Deeper levels and branches without URLs expand in place. Override with mode "tree" or "drill" on the branch. A label with a key and presentational true introduces an optional heading.

| presentation | Heading | Numeric key |
| --- | --- | --- |
| plain (default) | hidden | hidden |
| groups | shown | hidden |
| ids | hidden | shown |
| both | shown | shown |

Use the same storage-key across pages to retain expanded branches and desktop collapse. Use different keys for independent desks. The active URL restores drill depth and opens its ancestors. Set current to override the URL. Assign new arrays when editing the list. The named slots title and footer stay fixed. Default links remain readable before registration and when items is empty.

Add searchable for [ranked search](Search.md). Press / or Ctrl/Command K outside an editor. Use the arrow keys to visit results, Enter to follow a link, Escape to clear and then go back. Search includes hidden descendants. It preserves tree state. The desk-toggle event reports detail.collapsed. Read menu.path on desk-path to update a breadcrumb.
