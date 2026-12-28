---
name: infinite-canvas-objects
description: "Maintain layers, values, custom properties and optional runtime types."
---

# Infinite Canvas · Objects

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Read `node ic.mjs state`. Change a single field with `node ic.mjs set light '{"value":{"open":true},"schema":{"type":"object"}}' 0` when the current version is zero. Attach an independent nested property using `node ic.mjs add light property Owner '{"value":"Research"}'`. Inspect in Layers with L. Avoid deleting a subtree until its contents are understood and deletion is authorized. Use `hidden`, `locked`, `order`, `opacity` and `angle` as presentation fields.

See [the protocol](../../docs/API.md) for payloads and error handling.
