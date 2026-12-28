---
name: infinite-canvas-code
description: "Batch or stream validated operations from scripts."
---

# Infinite Canvas · Code

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Read docs/API.md. For one transaction write `{"base":0,"ops":[{"op":"add","id":"demo","data":{"parent":"sea","name":"Demo","kind":"space"}}]}` to a local JSON file, using the current revision as base. Submit with `node ic.mjs batch file.json`. For a feed send newline-delimited JSON to `node ic.mjs stream`. Await the acknowledgement before updating a dependency. Do not evaluate scripts embedded in the scene.

See [the protocol](../../docs/API.md) for payloads and error handling.
