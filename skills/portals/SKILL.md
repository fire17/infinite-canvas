---
name: infinite-canvas-portals
description: "Create new spaces, nest them and navigate to any object."
---

# Infinite Canvas · Portals

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Use `node ic.mjs add sea space Observatory '{"x":-120,"y":42,"w":120,"h":67.5}'`. Reuse the returned ID as a parent in subsequent edits. A place has its own 1600 × 900 coordinate system centered at zero. `node ic.mjs go light` follows the common ancestor of the current and target routes. This moves every live studio viewer. Navigate only when requested. Verify the final `view` response. The special return portal links to the root.

See [the protocol](../../docs/API.md) for payloads and error handling.
