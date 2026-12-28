---
name: infinite-canvas-bookmarks
description: "Save a camera and restore the exact location later."
---

# Infinite Canvas · Bookmarks

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Read `node ic.mjs view`. Add a bookmark with the reported space as parent and the exact camera as value, for example `node ic.mjs add light bookmark Desk '{"value":{"x":0,"y":83,"z":2}}'`. Restore with `node ic.mjs go light 0 83 2`. From the interface press K and choose the saved place. Keep bookmarks with their original space.

See [the protocol](../../docs/API.md) for payloads and error handling.
